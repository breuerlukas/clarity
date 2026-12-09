package de.lukasbreuer.clarity.api.space.investment.traderepublic;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import org.json.JSONObject;

import java.net.HttpCookie;
import java.net.http.HttpResponse;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * The cookies Trade Republic sets during the web login. They are the whole
 * session: the api keeps them encrypted and sends them back on every call
 * and when opening the websocket.
 */
@RequiredArgsConstructor(access = AccessLevel.PRIVATE)
public final class TradeRepublicCookies {
  public static TradeRepublicCookies empty() {
    return new TradeRepublicCookies(new LinkedHashMap<>());
  }

  public static TradeRepublicCookies fromJson(String json) {
    var cookies = new LinkedHashMap<String, String>();
    var object = new JSONObject(json);
    object.keySet().forEach(name -> cookies.put(name, object.getString(name)));
    return new TradeRepublicCookies(cookies);
  }

  private final Map<String, String> values;

  public void absorb(HttpResponse<?> response) {
    response.headers().allValues("set-cookie").stream()
      .flatMap(header -> HttpCookie.parse(header).stream())
      .forEach(this::absorb);
  }

  private void absorb(HttpCookie cookie) {
    if (cookie.getMaxAge() == 0) {
      values.remove(cookie.getName());
    } else {
      values.put(cookie.getName(), cookie.getValue());
    }
  }

  public String header() {
    return values.entrySet().stream()
      .map(entry -> entry.getKey() + "=" + entry.getValue())
      .collect(Collectors.joining("; "));
  }

  public String toJson() {
    return new JSONObject(values).toString();
  }
}
