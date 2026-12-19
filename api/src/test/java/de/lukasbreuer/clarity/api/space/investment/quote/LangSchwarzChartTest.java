package de.lukasbreuer.clarity.api.space.investment.quote;

import org.json.JSONObject;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

final class LangSchwarzChartTest {
  private static final String ANSWER = """
    {"info": {"isin": "IE00B4L5Y983"}, "series": {"history": {"data": [
      [1797552000000, 127.64], [1797638400000, null],
      [1797681511000, 130.15]]}}}""";

  @Test
  void readsPricesOldestFirstAndSkipsDaysWithoutOne() {
    var ticks = LangSchwarzChart.of(new JSONObject(ANSWER)).ticks("history");
    assertEquals(List.of(new BigDecimal("127.64"), new BigDecimal("130.15")),
      ticks.stream().map(QuoteTick::price).toList());
    assertEquals(LocalDate.of(2026, 12, 19), ticks.getLast().date());
  }

  @Test
  void hasNothingForASeriesTheAnswerLacks() {
    assertTrue(LangSchwarzChart.of(new JSONObject(ANSWER)).ticks("intraday")
      .isEmpty());
    assertTrue(LangSchwarzChart.of(new JSONObject()).ticks("history")
      .isEmpty());
  }
}