package expo.modules.maphttpclient

import android.app.Application
import android.content.Context
import expo.modules.core.interfaces.ApplicationLifecycleListener
import expo.modules.core.interfaces.Package

// Expo calls onCreate from MainApplication.onCreate, on the main thread and before any map loads.
class MapHttpClientPackage : Package {
  override fun createApplicationLifecycleListeners(
    context: Context,
  ): List<ApplicationLifecycleListener> = listOf(
    object : ApplicationLifecycleListener {
      override fun onCreate(application: Application) {
        MapHttpClient.install(application)
      }
    },
  )
}
