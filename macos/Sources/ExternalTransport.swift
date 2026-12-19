import Foundation
import Network
import WebKit

/// Parses and canonicalises a per-account proxy setting.
///
/// Accepted forms:
///   socks5://user:pass@host:port   (auth preserved!)
///   socks5h://host:port             (stored as socks5)
///   http://user:pass@host:port
///   host:port                       (plain, treated as HTTP proxy)
///   host:port:user:pass             (provider shorthand, HTTP proxy)
///
/// The previous version rebuilt the URL as "scheme://host:port" and
/// silently dropped the username/password, so authenticated proxies
/// (e.g. a Dante SOCKS5 with username auth) always failed both the
/// connection test and the account web view.
func normalizeAccountProxy(_ raw: String?) throws -> String? {
  let trimmed = (raw ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
  guard !trimmed.isEmpty else { return nil }

  var candidate = trimmed
  if !candidate.contains("://") {
    // Provider shorthand host:port:user:pass (password may contain ':').
    let parts = candidate.split(separator: ":", maxSplits: 3, omittingEmptySubsequences: false)
    if parts.count == 4, Int(parts[1]) != nil {
      var comps = URLComponents()
      comps.scheme = "http"
      comps.host = String(parts[0])
      comps.port = Int(parts[1])
      comps.user = String(parts[2])
      comps.password = String(parts[3])
      guard let url = comps.url else {
        throw AppError("Invalid proxy format, e.g. socks5://user:pass@host:1080 or http://127.0.0.1:7890")
      }
      candidate = url.absoluteString
    } else {
      candidate = "http://" + candidate
    }
  }

  guard var comps = URLComponents(string: candidate),
        var scheme = comps.scheme?.lowercased(),
        ["http", "https", "socks5", "socks5h"].contains(scheme),
        let host = comps.host, !host.isEmpty,
        let port = comps.port, (1...65535).contains(port) else {
    throw AppError("Invalid proxy format, e.g. socks5://user:pass@host:1080 or http://127.0.0.1:7890")
  }
  if scheme == "socks5h" { scheme = "socks5" }
  comps.scheme = scheme
  comps.path = ""
  comps.query = nil
  comps.fragment = nil
  // URLComponents re-encodes user/password, so credentials with
  // special characters survive the round trip.
  guard let url = comps.url else {
    throw AppError("Invalid proxy format, e.g. socks5://user:pass@host:1080 or http://127.0.0.1:7890")
  }
  return url.absoluteString
}

func makeProxyConfiguration(from proxyUrl: String) -> ProxyConfiguration? {
  guard let comps = URLComponents(string: proxyUrl),
        let host = comps.host, !host.isEmpty,
        let portNum = comps.port,
        let port = NWEndpoint.Port(rawValue: UInt16(portNum)) else {
    return nil
  }
  let endpoint = NWEndpoint.hostPort(host: NWEndpoint.Host(host), port: port)
  var configuration: ProxyConfiguration
  if comps.scheme?.lowercased() == "socks5" || comps.scheme?.lowercased() == "socks5h" {
    configuration = ProxyConfiguration(socksv5Proxy: endpoint)
  } else if comps.scheme?.lowercased() == "https" {
    configuration = ProxyConfiguration(httpCONNECTProxy: endpoint, tlsOptions: NWProtocolTLS.Options())
  } else {
    configuration = ProxyConfiguration(httpCONNECTProxy: endpoint, tlsOptions: nil)
  }
  // URLComponents.user/password are percent-decoded. Without this the
  // web view connects to the proxy anonymously and an auth-requiring
  // proxy (Dante username auth) rejects it.
  if let user = comps.user, !user.isEmpty {
    configuration.applyCredential(username: user, password: comps.password ?? "")
  }
  // Never silently fall back to the direct (real-IP) route when the
  // proxy is unreachable: a dead proxy must fail the load visibly.
  configuration.allowFailover = false
  return configuration
}

/// Proxy label safe to show anywhere: scheme://host:port, never
/// credentials (renderer maskedProxyLabel parity).
func maskedProxyLabel(_ proxyUrl: String?) -> String {
  guard let proxyUrl, !proxyUrl.isEmpty,
        let comps = URLComponents(string: proxyUrl),
        let host = comps.host, !host.isEmpty else { return "Dedicated proxy" }
  let scheme = comps.scheme?.lowercased() ?? "http"
  if let port = comps.port { return "\(scheme)://\(host):\(port)" }
  return "\(scheme)://\(host)"
}

/// Applies an account's proxy to its data store. Returns false when a
/// proxy is set but cannot be represented: the store is then pointed
/// at a dead local endpoint (fail closed) instead of being left with
/// `proxyConfigurations = []`, which WebKit treats as "system/direct"
/// and would leak the real IP behind a reassuring badge. An empty
/// proxyUrl is the only way to get the direct/system route.
@discardableResult
func applyProxyConfiguration(to store: WKWebsiteDataStore, proxyUrl: String?) -> Bool {
  guard let proxyUrl, !proxyUrl.isEmpty else {
    store.proxyConfigurations = []
    return true
  }
  guard let cfg = makeProxyConfiguration(from: proxyUrl) else {
    var dead = ProxyConfiguration(
      socksv5Proxy: NWEndpoint.hostPort(host: NWEndpoint.Host("127.0.0.1"), port: NWEndpoint.Port(rawValue: 9)!))
    dead.allowFailover = false
    store.proxyConfigurations = [dead]
    return false
  }
  store.proxyConfigurations = [cfg]
  return true
}

/// Exit IP through the given proxy (nil = direct), measured natively
/// with the exact ProxyConfiguration the web view uses. This is the
/// "expected" side of the in-account exit-IP check; it contacts
/// api.ipify.org, so it only runs on a proxy Save or an explicit
/// Check IP tap, never on ordinary page loads.
func fetchExitIp(proxyUrl: String?) async -> String? {
  let cfg = URLSessionConfiguration.ephemeral
  cfg.timeoutIntervalForRequest = 8
  cfg.timeoutIntervalForResource = 10
  if let proxyUrl, !proxyUrl.isEmpty {
    guard let proxyCfg = makeProxyConfiguration(from: proxyUrl) else { return nil }
    cfg.proxyConfigurations = [proxyCfg]
  }
  let session = URLSession(configuration: cfg)
  defer { session.invalidateAndCancel() }
  guard let url = URL(string: "https://api.ipify.org?format=json"),
        let (data, _) = try? await session.data(from: url),
        let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
        let ip = obj["ip"] as? String, !ip.isEmpty else { return nil }
  return ip
}

func testAccountProxy(_ rawProxy: String?) async throws -> ProxyTestResult {
  let proxyUrl = try normalizeAccountProxy(rawProxy)
  let targetHost = "muse.ai"
  let start = Date()

  let cfg = URLSessionConfiguration.ephemeral
  cfg.timeoutIntervalForRequest = 8
  cfg.timeoutIntervalForResource = 10
  if let p = proxyUrl {
    // Test through the exact ProxyConfiguration (including credentials)
    // the account web view will use. The old connectionProxyDictionary
    // path carried no username/password at all.
    guard let proxyCfg = makeProxyConfiguration(from: p) else {
      return ProxyTestResult(ok: false, latencyMs: 0, statusCode: nil, targetHost: targetHost, usedProxy: true, message: "Proxy unavailable (the host or port is not usable)")
    }
    cfg.proxyConfigurations = [proxyCfg]
  }

  let session = URLSession(configuration: cfg)
  defer { session.invalidateAndCancel() }
  var req = URLRequest(url: URL(string: "https://muse.ai/")!)
  req.httpMethod = "HEAD"
  do {
    let (_, resp) = try await session.data(for: req)
    let ms = Int(Date().timeIntervalSince(start) * 1000)
    let code = (resp as? HTTPURLResponse)?.statusCode
    if proxyUrl == nil {
      return ProxyTestResult(ok: true, latencyMs: ms, statusCode: code, targetHost: targetHost, usedProxy: false, message: "Direct connection OK · \(ms) ms (HTTP \(code ?? 200))")
    }
    return ProxyTestResult(ok: true, latencyMs: ms, statusCode: code, targetHost: targetHost, usedProxy: true, message: "Proxy reachable · \(ms) ms (HTTP \(code ?? 200))")
  } catch {
    let ms = Int(Date().timeIntervalSince(start) * 1000)
    if proxyUrl == nil {
      return ProxyTestResult(ok: false, latencyMs: ms, statusCode: nil, targetHost: targetHost, usedProxy: false, message: "Connection failed (\(error.localizedDescription), took \(ms) ms)")
    }
    return ProxyTestResult(ok: false, latencyMs: ms, statusCode: nil, targetHost: targetHost, usedProxy: true, message: "Proxy unavailable (\(error.localizedDescription), took \(ms) ms)")
  }
}

func renderMacroTemplate(_ template: String, input: String, account: String, url: String) -> String {
  let formatter = DateFormatter()
  formatter.dateFormat = "yyyy-MM-dd"
  let dateStr = formatter.string(from: Date())
  return template
    .replacingOccurrences(of: "{{input}}", with: input)
    .replacingOccurrences(of: "{{selection}}", with: "")
    .replacingOccurrences(of: "{{account}}", with: account)
    .replacingOccurrences(of: "{{url}}", with: url)
    .replacingOccurrences(of: "{{date}}", with: dateStr)
}

func executeOpenAiApiTurn(
  agent: ExternalAgentRecord,
  systemPrompt: String,
  userPrompt: String,
  onProgress: @escaping @Sendable (String) -> Void
) async throws -> String {
  let cleanBase = agent.baseUrl.trimmingCharacters(in: CharacterSet(charactersIn: "/ "))
  let endpointStr = cleanBase.hasSuffix("/chat/completions") ? cleanBase : "\(cleanBase)/chat/completions"
  guard let endpoint = URL(string: endpointStr) else { throw AppError("Invalid API Base URL") }

  var messages: [[String: String]] = []
  if !systemPrompt.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
    messages.append(["role": "system", "content": systemPrompt.trimmingCharacters(in: .whitespacesAndNewlines)])
  }
  messages.append(["role": "user", "content": userPrompt])

  let bodyObj: [String: Any] = ["model": agent.model, "stream": true, "messages": messages]
  var req = URLRequest(url: endpoint)
  req.httpMethod = "POST"
  req.timeoutInterval = 120
  req.setValue("application/json", forHTTPHeaderField: "Content-Type")
  if !agent.apiKey.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
    req.setValue("Bearer \(agent.apiKey.trimmingCharacters(in: .whitespacesAndNewlines))", forHTTPHeaderField: "Authorization")
  }
  req.httpBody = try JSONSerialization.data(withJSONObject: bodyObj)

  let (bytes, response) = try await URLSession.shared.bytes(for: req)
  let httpResp = response as? HTTPURLResponse
  let status = httpResp?.statusCode ?? 0
  guard (200...299).contains(status) else {
    var errBuf = ""
    for try await line in bytes.lines {
      errBuf += line
      if errBuf.count > 400 { break }
    }
    throw AppError("HTTP \(status): \(errBuf.prefix(240))")
  }

  let ct = (httpResp?.value(forHTTPHeaderField: "Content-Type") ?? "").lowercased()
  if !ct.contains("event-stream") && ct.contains("json") {
    var full = ""
    for try await line in bytes.lines { full += line }
    if let data = full.data(using: .utf8),
       let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
       let choices = json["choices"] as? [[String: Any]],
       let msg = choices.first?["message"] as? [String: Any],
       let content = msg["content"] as? String {
      let clean = content.trimmingCharacters(in: .whitespacesAndNewlines)
      onProgress(clean)
      return clean
    }
    throw AppError("API JSON response has no valid reply")
  }

  var acc = ""
  var lastEmit = Date.distantPast
  for try await rawLine in bytes.lines {
    let line = rawLine.trimmingCharacters(in: .whitespaces)
    guard line.hasPrefix("data:") else { continue }
    let payload = String(line.dropFirst(5)).trimmingCharacters(in: .whitespaces)
    if payload.isEmpty || payload == "[DONE]" { continue }
    if let data = payload.data(using: .utf8),
       let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
       let choices = json["choices"] as? [[String: Any]],
       let c0 = choices.first {
      let piece = ((c0["delta"] as? [String: Any])?["content"] as? String)
        ?? ((c0["message"] as? [String: Any])?["content"] as? String)
        ?? (c0["text"] as? String)
      if let p = piece, !p.isEmpty {
        acc += p
        if Date().timeIntervalSince(lastEmit) >= 0.16 {
          lastEmit = Date()
          onProgress(acc.trimmingCharacters(in: .whitespacesAndNewlines))
        }
      }
    }
  }
  let finalOut = acc.trimmingCharacters(in: .whitespacesAndNewlines)
  guard !finalOut.isEmpty else { throw AppError("Model API returned no valid reply") }
  onProgress(finalOut)
  return finalOut
}

func executeLocalCliTurn(
  agent: ExternalAgentRecord,
  fullPrompt: String,
  onProgress: @escaping @Sendable (String) -> Void
) async throws -> String {
  try await withCheckedThrowingContinuation { cont in
    DispatchQueue.global(qos: .userInitiated).async {
      let proc = Process()
      let usesPlaceholder = agent.args.contains(where: { $0.contains("{prompt}") })
      let finalArgs = usesPlaceholder ? agent.args.map { $0.replacingOccurrences(of: "{prompt}", with: fullPrompt) } : agent.args
      proc.executableURL = URL(fileURLWithPath: "/usr/bin/env")
      proc.arguments = [agent.command] + finalArgs
      if let wd = agent.workdir, !wd.isEmpty {
        proc.currentDirectoryURL = URL(fileURLWithPath: wd)
      }
      var env = ProcessInfo.processInfo.environment
      let home = NSHomeDirectory()
      let extras = ["/opt/homebrew/bin", "/usr/local/bin", "/usr/bin", "/bin", "\(home)/.local/bin", "\(home)/.npm-global/bin", "\(home)/.cargo/bin"]
      env["PATH"] = ([env["PATH"] ?? ""] + extras).filter { !$0.isEmpty }.joined(separator: ":")
      proc.environment = env

      let outPipe = Pipe()
      let errPipe = Pipe()
      let inPipe = Pipe()
      proc.standardOutput = outPipe
      proc.standardError = errPipe
      if !usesPlaceholder { proc.standardInput = inPipe }

      var stdoutData = Data()
      var stderrData = Data()
      let lock = NSLock()

      outPipe.fileHandleForReading.readabilityHandler = { fh in
        let chunk = fh.availableData
        guard !chunk.isEmpty else { return }
        lock.lock()
        stdoutData.append(chunk)
        let str = String(data: stdoutData, encoding: .utf8)?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        lock.unlock()
        if !str.isEmpty { onProgress(str) }
      }
      errPipe.fileHandleForReading.readabilityHandler = { fh in
        let chunk = fh.availableData
        guard !chunk.isEmpty else { return }
        lock.lock()
        if stderrData.count < 4096 { stderrData.append(chunk) }
        lock.unlock()
      }

      do {
        try proc.run()
      } catch {
        cont.resume(throwing: AppError("Failed to start local CLI \"\(agent.command)\": \(error.localizedDescription)"))
        return
      }

      if !usesPlaceholder {
        if let d = fullPrompt.data(using: .utf8) { try? inPipe.fileHandleForWriting.write(contentsOf: d) }
        try? inPipe.fileHandleForWriting.close()
      }

      let deadline = DispatchTime.now() + .seconds(120)
      let waitGroup = DispatchGroup()
      waitGroup.enter()
      DispatchQueue.global().async { proc.waitUntilExit(); waitGroup.leave() }
      if waitGroup.wait(timeout: deadline) == .timedOut {
        proc.terminate()
        cont.resume(throwing: AppError("Local CLI timed out (120 seconds)"))
        return
      }
      outPipe.fileHandleForReading.readabilityHandler = nil
      errPipe.fileHandleForReading.readabilityHandler = nil

      lock.lock()
      let outText = (String(data: stdoutData, encoding: .utf8) ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
      let errText = (String(data: stderrData, encoding: .utf8) ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
      lock.unlock()

      if !outText.isEmpty {
        onProgress(outText)
        cont.resume(returning: outText)
      } else {
        let msg = errText.isEmpty ? "Local CLI exited with code \(proc.terminationStatus) and produced no valid output" : String(errText.prefix(240))
        cont.resume(throwing: AppError(msg))
      }
    }
  }
}

private final class NoRedirectDelegate: NSObject, URLSessionTaskDelegate {
  func urlSession(
    _ session: URLSession,
    task: URLSessionTask,
    willPerformHTTPRedirection response: HTTPURLResponse,
    newRequest request: URLRequest,
    completionHandler: @escaping (URLRequest?) -> Void
  ) {
    completionHandler(nil)
  }
}

private func escapeJsonStringInner(_ s: String) -> String {
  if let data = try? JSONSerialization.data(withJSONObject: [s]),
     let arr = String(data: data, encoding: .utf8),
     arr.count >= 4 {
    return String(arr.dropFirst(2).dropLast(2))
  }
  return s
    .replacingOccurrences(of: "\\", with: "\\\\")
    .replacingOccurrences(of: "\"", with: "\\\"")
    .replacingOccurrences(of: "\n", with: "\\n")
    .replacingOccurrences(of: "\r", with: "\\r")
}

private func isForbiddenWebhookHost(_ host: String) -> Bool {
  let h = host.trimmingCharacters(in: CharacterSet(charactersIn: "[]")).trimmingCharacters(in: CharacterSet(charactersIn: ".")).lowercased()
  if h.isEmpty || h == "localhost" || h.hasSuffix(".localhost") || h.hasSuffix(".local") || h.hasSuffix(".internal") || h == "::1" || h == "0:0:0:0:0:0:0:1" {
    return true
  }
  let parts = h.split(separator: ".").compactMap { Int($0) }
  if parts.count == 4 && parts.allSatisfy({ $0 >= 0 && $0 <= 255 }) {
    let (a, b) = (parts[0], parts[1])
    if a == 0 || a == 10 || a == 127 { return true }
    if a == 169 && b == 254 { return true }
    if a == 172 && (16...31).contains(b) { return true }
    if a == 192 && b == 168 { return true }
    if a == 100 && (64...127).contains(b) { return true }
  }
  if h.hasPrefix("fc") || h.hasPrefix("fd") || h.hasPrefix("fe80") {
    return true
  }
  return false
}

func executePluginWebhook(action: PluginWebhookAction, input: String, account: String, url: String) async throws -> String {
  let renderedUrlStr = renderMacroTemplate(action.url, input: input, account: account, url: url)
  guard let endpoint = URL(string: renderedUrlStr),
        endpoint.scheme?.lowercased() == "https",
        let host = endpoint.host,
        !isForbiddenWebhookHost(host) else {
    throw AppError("For SSRF safety, webhooks only allow public HTTPS URLs")
  }
  var req = URLRequest(url: endpoint)
  req.httpMethod = action.method
  req.timeoutInterval = 30
  for (k, v) in action.headers { req.setValue(v, forHTTPHeaderField: k) }
  if action.method.uppercased() == "POST" {
    if req.value(forHTTPHeaderField: "Content-Type") == nil {
      req.setValue("application/json", forHTTPHeaderField: "Content-Type")
    }
    let bodyStr = renderMacroTemplate(
      action.bodyTemplate,
      input: escapeJsonStringInner(input),
      account: escapeJsonStringInner(account),
      url: escapeJsonStringInner(url)
    )
    req.httpBody = Data(bodyStr.utf8)
  }
  let noRedirect = NoRedirectDelegate()
  let session = URLSession(configuration: .ephemeral, delegate: noRedirect, delegateQueue: nil)
  defer { session.finishTasksAndInvalidate() }
  let (data, resp) = try await session.data(for: req)
  let code = (resp as? HTTPURLResponse)?.statusCode ?? 0
  if (300...399).contains(code) {
    throw AppError("Webhook returned a redirect (HTTP \(code)); not followed for safety")
  }
  let text = String(data: data, encoding: .utf8) ?? ""
  guard (200...299).contains(code) else { throw AppError("Webhook HTTP \(code): \(text.prefix(200))") }
  if let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any] {
    for k in ["result", "output", "text", "message"] {
      if let s = obj[k] as? String { return s }
    }
  }
  return text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? "Webhook executed successfully" : text.trimmingCharacters(in: .whitespacesAndNewlines)
}
