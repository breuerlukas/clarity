package de.lukasbreuer.clarity.api.space.investment.traderepublic;

import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

final class TradeRepublicLinkTest {
  @Test
  void scanningTurnsTheChallengeIntoALoginProcess() {
    var link = TradeRepublicLink.pending(UUID.randomUUID());
    assertFalse(link.isLoggingIn());
    link.startQrLogin("challenge", "cookies");
    assertTrue(link.awaitsScan());
    link.scanned("process");
    assertFalse(link.awaitsScan());
    assertTrue(link.isLoggingIn());
    assertEquals("process", link.processId());
  }

  @Test
  void aLoginWithPinDropsAnUnscannedChallenge() {
    var link = TradeRepublicLink.pending(UUID.randomUUID());
    link.startQrLogin("challenge", "cookies");
    link.startLogin("process", "cookies");
    assertFalse(link.awaitsScan());
  }
}