import ExpoModulesCore
import UIKit
import MediaPlayer

private final class PedalResponder: UIView {
  var onKey: ((String, Bool) -> Void)?
  override var canBecomeFirstResponder: Bool { true }

  override func pressesBegan(_ presses: Set<UIPress>, with event: UIPressesEvent?) {
    var remaining = Set<UIPress>()
    for press in presses {
      guard let key = press.key else { remaining.insert(press); continue }
      let name: String?
      switch key.keyCode {
      case .keyboardRightArrow: name = "ArrowRight"
      case .keyboardDownArrow: name = "ArrowDown"
      case .keyboardLeftArrow: name = "ArrowLeft"
      case .keyboardUpArrow: name = "ArrowUp"
      case .keyboardPageDown: name = "PageDown"
      case .keyboardPageUp: name = "PageUp"
      case .keyboardSpacebar: name = " "
      case .keyboardReturnOrEnter: name = "Enter"
      default: name = nil
      }
      if let name { onKey?(name, false) } else { remaining.insert(press) }
    }
    if !remaining.isEmpty { super.pressesBegan(remaining, with: event) }
  }
}

public final class StagePedalModule: Module {
  private var responder: PedalResponder?
  private var remoteTargets: [(MPRemoteCommand, Any, Bool)] = []

  public func definition() -> ModuleDefinition {
    Name("StagePedal")
    Events("onPedal")
    AsyncFunction("start") { try self.startCapture() }.runOnQueue(.main)
    AsyncFunction("stop") { self.stopCapture() }.runOnQueue(.main)
    OnAppEntersBackground { self.stopCapture() }
    OnDestroy { DispatchQueue.main.async { self.stopCapture() } }
  }

  private func startCapture() throws {
    stopCapture()
    guard let controller = appContext?.utilities?.currentViewController() else {
      throw NSError(domain: "StagePedal", code: 1, userInfo: [NSLocalizedDescriptionKey: "No foreground view controller"])
    }
    let input = PedalResponder(frame: CGRect(x: 0, y: 0, width: 1, height: 1))
    input.isAccessibilityElement = false
    input.accessibilityElementsHidden = true
    input.onKey = { [weak self] key, repeated in self?.sendEvent("onPedal", ["key": key, "repeat": repeated]) }
    controller.view.addSubview(input)
    guard input.becomeFirstResponder() else {
      input.removeFromSuperview()
      throw NSError(domain: "StagePedal", code: 2, userInfo: [NSLocalizedDescriptionKey: "Keyboard capture unavailable"])
    }
    responder = input
    let center = MPRemoteCommandCenter.shared()
    for (command, key) in [(center.nextTrackCommand, "MediaNextTrack"), (center.previousTrackCommand, "MediaPreviousTrack")] {
      let wasEnabled = command.isEnabled
      command.isEnabled = true
      let target = command.addTarget { [weak self] _ in
        self?.sendEvent("onPedal", ["key": key, "repeat": false])
        return .success
      }
      remoteTargets.append((command, target, wasEnabled))
    }
  }

  private func stopCapture() {
    responder?.resignFirstResponder()
    responder?.removeFromSuperview()
    responder = nil
    for (command, target, wasEnabled) in remoteTargets { command.removeTarget(target); command.isEnabled = wasEnabled }
    remoteTargets.removeAll()
  }
}
