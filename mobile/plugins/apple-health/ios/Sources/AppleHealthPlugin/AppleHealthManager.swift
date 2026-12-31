import Foundation
import HealthKit

final class AppleHealthManager {
    private let store = HKHealthStore()
    private let isoFormatter: ISO8601DateFormatter = {
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return f
    }()

    func isAvailable() -> Bool {
        HKHealthStore.isHealthDataAvailable()
    }

    private func readTypes() -> Set<HKObjectType> {
        var types: Set<HKObjectType> = [HKObjectType.workoutType()]
        let ids: [HKQuantityTypeIdentifier] = [
            .activeEnergyBurned,
            .distanceWalkingRunning,
            .distanceCycling,
            .distanceSwimming,
            .heartRate
        ]
        for id in ids {
            if let t = HKObjectType.quantityType(forIdentifier: id) {
                types.insert(t)
            }
        }
        return types
    }

    func requestAuthorization() async throws {
        try await store.requestAuthorization(toShare: [], read: readTypes())
    }

    func fetchWorkouts(forDateString dateStr: String, timeZoneId: String) async throws -> [[String: Any]] {
        let tz = TimeZone(identifier: timeZoneId) ?? .current
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = tz

        let parts = dateStr.split(separator: "-").compactMap { Int($0) }
        guard parts.count == 3 else {
            throw NSError(
                domain: "AppleHealthManager",
                code: 1,
                userInfo: [NSLocalizedDescriptionKey: "Invalid date format. Expected YYYY-MM-DD."]
            )
        }
        var comps = DateComponents()
        comps.year = parts[0]
        comps.month = parts[1]
        comps.day = parts[2]
        comps.hour = 0
        comps.minute = 0
        comps.second = 0
        comps.timeZone = tz

        guard let startOfDay = calendar.date(from: comps),
              let endOfDay = calendar.date(byAdding: .day, value: 1, to: startOfDay) else {
            throw NSError(
                domain: "AppleHealthManager",
                code: 2,
                userInfo: [NSLocalizedDescriptionKey: "Could not compute day bounds for \(dateStr)."]
            )
        }

        let workouts = try await queryWorkouts(start: startOfDay, end: endOfDay)
        let capped = Array(workouts.prefix(12))
        var out: [[String: Any]] = []
        out.reserveCapacity(capped.count)

        for workout in capped {
            let mapped = mapActivity(workout)
            let durationMin = round((workout.duration / 60.0) * 10.0) / 10.0
            let calories = await queryActiveCalories(for: workout)
            let distanceMiles = await queryDistanceMiles(for: workout)
            let hr = await queryHeartRate(for: workout)

            let rawSourceName = workout.sourceRevision.source.name.trimmingCharacters(in: .whitespacesAndNewlines)
            let deviceName: String
            if let model = workout.device?.name, !model.isEmpty {
                deviceName = model
            } else if rawSourceName.localizedCaseInsensitiveContains("watch") {
                deviceName = rawSourceName
            } else if !rawSourceName.isEmpty && rawSourceName.lowercased() != "health" {
                deviceName = rawSourceName
            } else {
                deviceName = "Apple Watch"
            }

            out.append([
                "id": workout.uuid.uuidString,
                "source": "apple_health",
                "activityType": mapped.activityType,
                "chip": mapped.chip,
                "iconSlug": mapped.iconSlug,
                "title": mapped.title,
                "startTime": isoFormatter.string(from: workout.startDate),
                "endTime": isoFormatter.string(from: workout.endDate),
                "durationMinutes": durationMin,
                "distanceMiles": distanceMiles.map { round($0 * 100.0) / 100.0 } ?? NSNull(),
                "activeCalories": calories.map { Int(round($0)) } ?? NSNull(),
                "avgHeartRate": hr.avg.map { Int(round($0)) } ?? NSNull(),
                "maxHeartRate": hr.max.map { Int(round($0)) } ?? NSNull(),
                "deviceName": String(deviceName.prefix(40))
            ])
        }
        return out
    }

    private func queryWorkouts(start: Date, end: Date) async throws -> [HKWorkout] {
        let predicate = HKQuery.predicateForSamples(withStart: start, end: end, options: .strictStartDate)
        let sort = NSSortDescriptor(key: HKSampleSortIdentifierStartDate, ascending: true)

        return try await withCheckedThrowingContinuation { continuation in
            let query = HKSampleQuery(
                sampleType: HKObjectType.workoutType(),
                predicate: predicate,
                limit: 24,
                sortDescriptors: [sort]
            ) { _, samples, error in
                if let error = error {
                    continuation.resume(throwing: error)
                    return
                }
                let list = (samples as? [HKWorkout]) ?? []
                continuation.resume(returning: list)
            }
            store.execute(query)
        }
    }

    private func queryActiveCalories(for workout: HKWorkout) async -> Double? {
        guard let calType = HKQuantityType.quantityType(forIdentifier: .activeEnergyBurned) else {
            return nil
        }
        if #available(iOS 16.0, *),
           let sum = workout.statistics(for: calType)?.sumQuantity() {
            let val = sum.doubleValue(for: .kilocalorie())
            return val > 0 ? val : nil
        }
        let val = await querySum(type: calType, unit: .kilocalorie(), start: workout.startDate, end: workout.endDate)
        return (val ?? 0) > 0 ? val : nil
    }

    private func queryDistanceMiles(for workout: HKWorkout) async -> Double? {
        let typeId: HKQuantityTypeIdentifier
        switch workout.workoutActivityType {
        case .running, .trackAndField, .walking, .hiking:
            typeId = .distanceWalkingRunning
        case .cycling, .handCycling:
            typeId = .distanceCycling
        case .swimming:
            typeId = .distanceSwimming
        default:
            return nil
        }

        if let distType = HKQuantityType.quantityType(forIdentifier: typeId) {
            if #available(iOS 16.0, *),
               let sum = workout.statistics(for: distType)?.sumQuantity() {
                let miles = sum.doubleValue(for: .mile())
                return miles > 0 ? miles : nil
            }
            if let val = await querySum(type: distType, unit: .mile(), start: workout.startDate, end: workout.endDate),
               val > 0 {
                return val
            }
        }
        return nil
    }

    private func querySum(type: HKQuantityType, unit: HKUnit, start: Date, end: Date) async -> Double? {
        let predicate = HKQuery.predicateForSamples(withStart: start, end: end, options: .strictStartDate)
        return await withCheckedContinuation { continuation in
            let query = HKStatisticsQuery(
                quantityType: type,
                quantitySamplePredicate: predicate,
                options: .cumulativeSum
            ) { _, stats, _ in
                let val = stats?.sumQuantity()?.doubleValue(for: unit)
                continuation.resume(returning: val)
            }
            store.execute(query)
        }
    }

    private func queryHeartRate(for workout: HKWorkout) async -> (avg: Double?, max: Double?) {
        guard let hrType = HKQuantityType.quantityType(forIdentifier: .heartRate) else {
            return (nil, nil)
        }
        let bpmUnit = HKUnit.count().unitDivided(by: .minute())
        if #available(iOS 16.0, *), let stats = workout.statistics(for: hrType) {
            let avgVal = stats.averageQuantity()?.doubleValue(for: bpmUnit)
            let maxVal = stats.maximumQuantity()?.doubleValue(for: bpmUnit)
            if avgVal != nil || maxVal != nil {
                return (
                    (avgVal ?? 0) > 0 ? avgVal : nil,
                    (maxVal ?? 0) > 0 ? maxVal : nil
                )
            }
        }

        let predicate = HKQuery.predicateForSamples(
            withStart: workout.startDate,
            end: workout.endDate,
            options: .strictStartDate
        )
        return await withCheckedContinuation { continuation in
            let query = HKStatisticsQuery(
                quantityType: hrType,
                quantitySamplePredicate: predicate,
                options: [.discreteAverage, .discreteMax]
            ) { _, stats, _ in
                let avgVal = stats?.averageQuantity()?.doubleValue(for: bpmUnit)
                let maxVal = stats?.maximumQuantity()?.doubleValue(for: bpmUnit)
                continuation.resume(returning: (
                    (avgVal ?? 0) > 0 ? avgVal : nil,
                    (maxVal ?? 0) > 0 ? maxVal : nil
                ))
            }
            store.execute(query)
        }
    }

    private func mapActivity(_ workout: HKWorkout) -> (chip: String, activityType: String, title: String, iconSlug: String) {
        let isIndoor = (workout.metadata?[HKMetadataKeyIndoorWorkout] as? Bool) ?? false
        switch workout.workoutActivityType {
        case .running, .trackAndField:
            return ("Run", "Running", isIndoor ? "Indoor Run" : "Outdoor Run", "running")
        case .walking:
            return ("Walk", "Walking", isIndoor ? "Indoor Walk" : "Outdoor Walk", "walking")
        case .hiking:
            return ("Hike", "Hiking", "Hike", "hiking")
        case .traditionalStrengthTraining:
            return ("Lift", "Strength Training", "Strength Training", "strength")
        case .functionalStrengthTraining:
            return ("Functional", "Functional Strength", "Functional Strength", "functional-strength")
        case .coreTraining:
            return ("Core", "Core Training", "Core Training", "core-training")
        case .pilates:
            return ("Pilates", "Pilates", "Pilates", "pilates")
        case .cycling, .handCycling:
            return ("Cycle", "Cycling", isIndoor ? "Indoor Cycle" : "Outdoor Cycle", "cycling")
        case .yoga, .mindAndBody:
            return ("Yoga", "Yoga", "Yoga", "yoga")
        case .tennis:
            return ("Tennis", "Tennis", "Tennis", "tennis")
        case .pickleball:
            return ("Pickleball", "Pickleball", "Pickleball", "pickleball")
        case .racquetball, .squash, .tableTennis, .badminton:
            return ("Racquet", "Racquet Sport", "Racquet Sport", "racquet-sport")
        case .swimming:
            return ("Swim", "Swimming", isIndoor ? "Pool Swim" : "Open Water Swim", "swimming")
        case .highIntensityIntervalTraining:
            return ("HIIT", "HIIT", "HIIT", "hiit")
        case .rowing:
            return ("Rowing", "Rowing", "Rowing", "rowing")
        case .elliptical:
            return ("Elliptical", "Elliptical", "Elliptical", "elliptical")
        case .stairClimbing, .stairs:
            return ("Stairs", "Stairs", "Stair Climber", "stair-climber")
        case .basketball:
            return ("Basketball", "Basketball", "Basketball", "basketball")
        case .soccer:
            return ("Soccer", "Soccer", "Soccer", "soccer")
        case .dance, .cardioDance, .socialDance:
            return ("Dance", "Dance", "Dance", "dance")
        case .boxing:
            return ("Boxing", "Boxing", "Boxing", "boxing")
        case .kickboxing, .martialArts:
            return ("Boxing", "Kickboxing", "Kickboxing", "boxing")
        case .barre:
            return ("Barre", "Barre", "Barre", "barre")
        case .climbing:
            return ("Climbing", "Climbing", "Climbing", "climbing")
        case .volleyball:
            return ("Volleyball", "Volleyball", "Volleyball", "volleyball")
        case .golf:
            return ("Golf", "Golf", "Golf", "golf")
        case .jumpRope:
            return ("Jump Rope", "Jump Rope", "Jump Rope", "jump-rope")
        case .flexibility:
            return ("Mobility", "Mobility & Stretching", "Mobility & Stretching", "mobility")
        case .cooldown:
            return ("Recovery", "Recovery", "Cooldown / Recovery", "foam-rolling")
        case .crossTraining, .mixedCardio:
            return ("Circuit", "Cross-Training", "Circuit / Cross-Training", "circuit-training")
        default:
            return ("Other", "Workout", "Workout", "circuit-training")
        }
    }
}
