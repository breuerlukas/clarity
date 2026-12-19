package de.lukasbreuer.clarity.api.space.investment.traderepublic;

import org.json.JSONObject;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.Map;

/**
 * The HTTP side of Trade Republic's unofficial web api, as used by
 * app.traderepublic.com: the login with phone and PIN that the owner
 * confirms in the app, keeping the session alive and reading the depot
 * number. The api is undocumented and may change at any time; see
 * docs/trade-republic.md.
 */
@Component
public final class TradeRepublicWeb {
  private static final String HOST = "https://api.traderepublic.com";
  private static final String LOGIN = "/api/v2/auth/web/login";
  private static final String APP_VERSION = "2.2631.13";
  private static final String USER_AGENT = "Mozilla/5.0 (X11; Linux x86_64) " +
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36";
  private final HttpClient client = HttpClient.newBuilder()
    .connectTimeout(Duration.ofSeconds(10)).build();

  /**
   * @return The id of the login process the owner confirms in the app
   */
  public String startLogin(
    String phone, String pin, String deviceId, TradeRepublicCookies cookies
  ) {
    var body = new JSONObject(Map.of("phoneNumber", phone, "pin", pin));
    return send(post(LOGIN, body), deviceId, cookies)
      .getString("processId");
  }

  /**
   * @return The process with its status (PENDING, CONFIRMED, COMPLETED, …)
   *   and the action Trade Republic still requires
   */
  public JSONObject loginProcess(
    String processId, String deviceId, TradeRepublicCookies cookies
  ) {
    return send(request(LOGIN + "/processes/" + processId).GET(), deviceId,
      cookies);
  }

  /**
   * @return The challenge with its id and what the QR code has to encode
   */
  public JSONObject startQrLogin(
    String deviceId, TradeRepublicCookies cookies
  ) {
    return send(request(LOGIN + "/qr-challenges")
      .POST(HttpRequest.BodyPublishers.noBody()), deviceId, cookies);
  }

  /**
   * @return The challenge, carrying a processId once the code was scanned
   */
  public JSONObject qrChallenge(
    String challengeId, String deviceId, TradeRepublicCookies cookies
  ) {
    return send(request(LOGIN + "/qr-challenges/" + challengeId).GET(),
      deviceId, cookies);
  }

  public void verifyCode(
    String processId, String code, String deviceId,
    TradeRepublicCookies cookies
  ) {
    send(post(LOGIN + "/processes/" + processId +
      "/authenticator-verification", new JSONObject(Map.of("code", code))),
      deviceId, cookies);
  }

  /**
   * Trade Republic's web session only lasts minutes unless it is refreshed.
   */
  public void refresh(String deviceId, TradeRepublicCookies cookies) {
    send(request("/api/v1/auth/web/session").GET(), deviceId, cookies);
  }

  public String securitiesAccount(
    String deviceId, TradeRepublicCookies cookies
  ) {
    return send(request("/api/v2/auth/account").GET(), deviceId, cookies)
      .getString("securitiesAccountNumber");
  }

  private HttpRequest.Builder post(String path, JSONObject body) {
    return request(path).header("Content-Type", "application/json")
      .POST(HttpRequest.BodyPublishers.ofString(body.toString()));
  }

  private HttpRequest.Builder request(String path) {
    return HttpRequest.newBuilder(URI.create(HOST + path))
      .timeout(Duration.ofSeconds(20))
      .header("User-Agent", USER_AGENT)
      .header("X-TR-App-Version", APP_VERSION)
      .header("X-Tr-Platform", "web-pro")
      .header("Accept-Language", "de");
  }

  private JSONObject send(
    HttpRequest.Builder builder, String deviceId, TradeRepublicCookies cookies
  ) {
    builder.header("X-TR-Device-Info", deviceInfo(deviceId));
    if (!cookies.header().isEmpty()) {
      builder.header("Cookie", cookies.header());
    }
    var response = exchange(builder.build());
    cookies.absorb(response);
    if (response.statusCode() >= 300) {
      throw TradeRepublicFailure.forStatus(response.statusCode(),
        response.body());
    }
    return response.body().isBlank() ? new JSONObject() :
      new JSONObject(response.body());
  }

  private HttpResponse<String> exchange(HttpRequest request) {
    try {
      return client.send(request, HttpResponse.BodyHandlers.ofString());
    } catch (IOException exception) {
      throw TradeRepublicFailure.of("CONNECTION", exception.getMessage());
    } catch (InterruptedException exception) {
      Thread.currentThread().interrupt();
      throw TradeRepublicFailure.of("CONNECTION", "interrupted");
    }
  }

  /**
   * Describes a desktop browser; the stable id lets Trade Republic
   * recognise the api as the same device on every login.
   */
  private String deviceInfo(String deviceId) {
    var info = new JSONObject(Map.of("stableDeviceId", deviceId,
      "browser", "Chrome", "browserVersion", "146.0.0.0", "os", "Linux",
      "osVersion", "x86_64", "timezone", "Europe/Berlin",
      "timezoneOffset", -60, "screen", "1920x1080x24",
      "preferredLanguages", new String[]{"de"}, "numberOfCores", 8));
    return Base64.getEncoder().encodeToString(
      info.toString().getBytes(StandardCharsets.UTF_8));
  }
}
