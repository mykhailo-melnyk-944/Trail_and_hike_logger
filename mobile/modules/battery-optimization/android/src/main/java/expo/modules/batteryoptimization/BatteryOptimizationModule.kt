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
      if (context == null) {
        false
      } else {
        val power = context.getSystemService(Context.POWER_SERVICE) as PowerManager
        !power.isIgnoringBatteryOptimizations(context.packageName)
      }
    }
  }
}
