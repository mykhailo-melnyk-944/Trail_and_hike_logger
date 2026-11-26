package expo.modules.maphttpclient

import android.content.Context
import android.util.Log
import okhttp3.Dispatcher
import okhttp3.OkHttpClient
import org.maplibre.android.MapLibre
import org.maplibre.android.module.http.HttpRequestUtil

// Gives MapLibre its own HTTP client: at most 4 requests at once to one server and a User-Agent
// naming the app. OpenFreeMap allows offline downloads only under these two conditions, and
// MapLibre itself allows 20 parallel requests per server. MapLibre uses the client for every
// request, offline packs included.
//
// Note: TransformRequestManager from MapLibre would replace this client with its own, so the app
// must not use it.
object MapHttpClient {
  private const val TAG = "MapHttpClient"
  private const val MAX_REQUESTS_PER_HOST = 4

  // Whether install() went through. The app downloads offline areas only then.
  @Volatile
  var installed = false
    private set

  fun install(context: Context) {
    try {
      val appContext = context.applicationContext
      // Must come first: while HttpRequestImpl loads, it reads the app context from MapLibre, which
      // throws until getInstance() has run. The React Native library makes the same call later and
      // gets this instance.
      MapLibre.getInstance(appContext)
      val userAgent = userAgent(appContext)
      val dispatcher = Dispatcher()
      dispatcher.maxRequestsPerHost = MAX_REQUESTS_PER_HOST
      val client = OkHttpClient.Builder()
        .dispatcher(dispatcher)
        .addInterceptor { chain ->
          chain.proceed(chain.request().newBuilder().header("User-Agent", userAgent).build())
        }
        .build()
      HttpRequestUtil.setOkHttpClient(client)
      installed = true
    } catch (error: Throwable) {
      // Throwable, not Exception: a failing class load is an Error. The app still starts, maps
      // load with MapLibre's default client, and offline downloads stay off.
      Log.e(TAG, "MapLibre HTTP client not set, offline downloads are off", error)
    }
  }

  // Unique per app, as OpenFreeMap asks: name, version and the Android package.
  private fun userAgent(context: Context): String {
    @Suppress("DEPRECATION") // The flags overload needs API 33; this one works on all versions.
    val version = context.packageManager.getPackageInfo(context.packageName, 0).versionName
    return "Stopa/$version (${context.packageName})"
  }
}
