package de.lukasbreuer.clarity.api.space.investment.traderepublic;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import org.json.JSONObject;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.WebSocket;
import java.time.Duration;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

/**
 * One websocket connection to Trade Republic. Frames read
 * "id code payload": A carries a full snapshot, D a delta, C closes, E is
 * an error. A request subscribes, takes the first snapshot and unsubscribes,
 * so deltas never matter here.
 */
@RequiredArgsConstructor(access = AccessLevel.PRIVATE)
public final class TradeRepublicSocket implements AutoCloseable {
  private static final String CONNECT = "connect 31 {\"locale\":\"de\"," +
    "\"platformId\":\"webtrading\",\"platformVersion\":\"chrome - 146.0.0\"," +
    "\"clientId\":\"app.traderepublic.com\",\"clientVersion\":\"5582\"}";
  private static final long TIMEOUT_SECONDS = 10;

  public static TradeRepublicSocket open(TradeRepublicCookies cookies) {
    var frames = new LinkedBlockingQueue<String>();
    var socket = HttpClient.newHttpClient().newWebSocketBuilder()
      .connectTimeout(Duration.ofSeconds(10))
      .header("Cookie", cookies.header())
      .buildAsync(URI.create("wss://api.traderepublic.com"),
        TradeRepublicFrames.into(frames))
      .orTimeout(TIMEOUT_SECONDS, TimeUnit.SECONDS)
      .exceptionally(_ -> null).join();
    if (socket == null) {
      throw TradeRepublicFailure.of("CONNECTION", "websocket");
    }
    var connection = new TradeRepublicSocket(socket, frames);
    connection.handshake();
    return connection;
  }

  private final WebSocket socket;
  private final BlockingQueue<String> frames;
  private int nextId = 1;

  private void handshake() {
    socket.sendText(CONNECT, true).join();
    if (!"connected".equals(nextFrame())) {
      throw TradeRepublicFailure.of("CONNECTION", "handshake");
    }
  }

  public JSONObject request(JSONObject subscription) {
    var id = String.valueOf(nextId++);
    socket.sendText("sub " + id + " " + subscription, true).join();
    var snapshot = snapshotOf(id);
    socket.sendText("unsub " + id, true).join();
    return snapshot;
  }

  private JSONObject snapshotOf(String id) {
    var frame = nextFrame();
    while (!frame.startsWith(id + " ")) {
      frame = nextFrame();
    }
    var payload = frame.substring(id.length() + 1);
    if (payload.startsWith("E")) {
      throw TradeRepublicFailure.of(payload.contains("AUTHENTICATION") ?
        "EXPIRED" : "CONNECTION", payload);
    }
    return new JSONObject(payload.substring(1).strip());
  }

  private String nextFrame() {
    try {
      var frame = frames.poll(TIMEOUT_SECONDS, TimeUnit.SECONDS);
      if (frame == null) {
        throw TradeRepublicFailure.of("CONNECTION", "timeout");
      }
      return frame;
    } catch (InterruptedException exception) {
      Thread.currentThread().interrupt();
      throw TradeRepublicFailure.of("CONNECTION", "interrupted");
    }
  }

  @Override
  public void close() {
    socket.sendClose(WebSocket.NORMAL_CLOSURE, "").exceptionally(_ -> null);
  }
}
