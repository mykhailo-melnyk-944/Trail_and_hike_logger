package expo.modules.batteryoptimization

import android.content.Context
import android.os.PowerManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Tells JavaScript whether Android's battery optimization applies to the app. When it does, some
// phones stop the recording in the background to save battery, despite its foreground service
// (src/features/tracking/batteryOptimization.ts).
class BatteryOptimizationModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("BatteryOptimization")

    Function("isOptimized") {
      val context = appContext.reactContext
      val power = context?.getSystemService(Context.POWER_SERVICE) as? PowerManager
      // Unknown counts as not optimized, so the app doesn't warn without a reason.
      // (No line may start with "!" after a cast: Kotlin would read it as part of the type.)
      context != null && power != null && !power.isIgnoringBatteryOptimizations(context.packageName)
    }
  }
}
