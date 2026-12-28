import Foundation
import Capacitor

@objc(AppleHealthPlugin)
public class AppleHealthPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AppleHealthPlugin"
    public let jsName = "AppleHealth"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "isAvailable", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestAuthorization", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getWorkoutsForDate", returnType: CAPPluginReturnPromise)
    ]

    private let manager = AppleHealthManager()

    @objc func isAvailable(_ call: CAPPluginCall) {
        call.resolve([
            "available": manager.isAvailable()
        ])
    }

    @objc func requestAuthorization(_ call: CAPPluginCall) {
        guard manager.isAvailable() else {
            call.reject("Apple Health is not available on this device.")
            return
        }
        Task {
            do {
                try await manager.requestAuthorization()
                call.resolve(["authorized": true])
            } catch {
                call.reject(error.localizedDescription, nil, error)
            }
        }
    }

    @objc func getWorkoutsForDate(_ call: CAPPluginCall) {
        guard manager.isAvailable() else {
            call.resolve(["workouts": []])
            return
        }
        let dateStr = call.getString("date") ?? ""
        let timeZoneId = call.getString("timeZone") ?? TimeZone.current.identifier
        Task {
            do {
                let workouts = try await manager.fetchWorkouts(forDateString: dateStr, timeZoneId: timeZoneId)
                call.resolve(["workouts": workouts])
            } catch {
                call.reject(error.localizedDescription, nil, error)
            }
        }
    }
}
