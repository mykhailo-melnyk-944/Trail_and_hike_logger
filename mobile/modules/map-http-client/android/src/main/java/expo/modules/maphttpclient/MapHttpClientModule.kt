package expo.modules.maphttpclient

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Tells JavaScript whether the client is set (src/features/map/offline/mapHttpClient.ts).
class MapHttpClientModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("MapHttpClient")

    Function("isInstalled") { MapHttpClient.installed }
  }
}
