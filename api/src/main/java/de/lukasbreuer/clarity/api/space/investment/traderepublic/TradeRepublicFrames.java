package de.lukasbreuer.clarity.api.space.investment.traderepublic;

import lombok.RequiredArgsConstructor;

import java.net.http.WebSocket;
import java.util.Queue;
import java.util.concurrent.CompletionStage;

/**
 * Collects the websocket's text frames, which may arrive in parts, into a
 * queue the socket reads from.
 */
@RequiredArgsConstructor(staticName = "into")
final class TradeRepublicFrames implements WebSocket.Listener {
  private final Queue<String> frames;
  private final StringBuilder partial = new StringBuilder();

  @Override
  public CompletionStage<?> onText(
    WebSocket socket, CharSequence data, boolean last
  ) {
    partial.append(data);
    if (last) {
      frames.add(partial.toString());
      partial.setLength(0);
    }
    socket.request(1);
    return null;
  }
}
