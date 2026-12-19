package de.lukasbreuer.clarity.api.web.space;

import de.lukasbreuer.clarity.api.space.SpaceRepository;
import de.lukasbreuer.clarity.api.space.investment.traderepublic.TradeRepublicLink;
import de.lukasbreuer.clarity.api.space.investment.traderepublic.TradeRepublicLinkRepository;
import de.lukasbreuer.clarity.api.space.investment.traderepublic.TradeRepublicLogin;
import de.lukasbreuer.clarity.api.space.investment.traderepublic.TradeRepublicQrLogin;
import de.lukasbreuer.clarity.api.space.investment.traderepublic.TradeRepublicSync;
import de.lukasbreuer.clarity.api.web.request.ApiRequestBody;
import de.lukasbreuer.clarity.api.web.request.UuidParameter;
import de.lukasbreuer.clarity.api.web.response.ApiResponse;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.regex.Pattern;

/**
 * Links a space's depot to Trade Republic: start the login with a QR code
 * or with phone and PIN, confirm it, read the depot now and unlink. Error
 * codes: 5001 unknown space, 8310 no link or login, 8311 invalid phone or
 * PIN; failures of Trade Republic itself map through
 * {@link TradeRepublicErrors}.
 */
@RestController
@RequiredArgsConstructor
public final class TradeRepublicController {
  private static final Pattern PHONE = Pattern.compile("\\+[0-9]{8,15}");
  private static final Pattern PIN = Pattern.compile("[0-9]{4}");
  private final SpaceRepository spaceRepository;
  private final TradeRepublicLinkRepository linkRepository;
  private final TradeRepublicLogin login;
  private final TradeRepublicQrLogin qrLogin;
  private final TradeRepublicSync sync;
  private final TradeRepublicErrors errors;

  @RequestMapping(path = "/investments/trade-republic/",
    method = RequestMethod.GET)
  public CompletableFuture<ApiResponse> findLink(
    @RequestParam("space") String space
  ) {
    return UuidParameter.parse(space)
      .map(spaceId -> linkRepository.findById(spaceId)
        .thenApply(this::linkResponse))
      .orElse(ApiResponse.error(5001).future());
  }

  @RequestMapping(path = "/investments/trade-republic/login/",
    method = RequestMethod.POST)
  public CompletableFuture<ApiResponse> startLogin(
    @RequestBody String payload, HttpServletResponse response
  ) {
    var body = ApiRequestBody.of(payload, response);
    var spaceId = body.getUUID("space");
    var phone = body.getString("phone", 20).replace(" ", "");
    var pin = body.getString("pin", 4);
    if (!PHONE.matcher(phone).matches() || !PIN.matcher(pin).matches()) {
      return ApiResponse.error(8311).future();
    }
    return spaceRepository.existsById(spaceId).thenCompose(exists -> exists ?
      errors.guard(() -> linkResponse(Optional.of(
        login.start(spaceId, phone, pin)))) :
      ApiResponse.error(5001).future());
  }

  @RequestMapping(path = "/investments/trade-republic/qr/",
    method = RequestMethod.POST)
  public CompletableFuture<ApiResponse> startQrLogin(
    @RequestBody String payload, HttpServletResponse response
  ) {
    var spaceId = ApiRequestBody.of(payload, response).getUUID("space");
    return spaceRepository.existsById(spaceId).thenCompose(exists -> exists ?
      errors.guard(() -> ApiResponse.success(Map.of("qr_payload",
        qrLogin.start(spaceId)))) :
      ApiResponse.error(5001).future());
  }

  @RequestMapping(path = "/investments/trade-republic/confirm/",
    method = RequestMethod.POST)
  public CompletableFuture<ApiResponse> confirm(
    @RequestBody String payload, HttpServletResponse response
  ) {
    var body = ApiRequestBody.of(payload, response);
    var code = body.getString("code", 8).trim();
    return linkRepository.findById(body.getUUID("space"))
      .thenCompose(link -> link.filter(TradeRepublicLink::isLoggingIn)
        .map(found -> errors.guard(() -> confirmed(found, code)))
        .orElse(ApiResponse.error(8310).future()));
  }

  /**
   * While the QR code is unscanned the answer carries the action QR_SCAN
   * and, when Trade Republic renewed it, what the code has to encode.
   */
  private ApiResponse confirmed(TradeRepublicLink link, String code) {
    var qrPayload = link.awaitsScan() ? qrLogin.poll(link) : "";
    var action = link.awaitsScan() ? "QR_SCAN" : login.advance(link, code);
    if (action.isEmpty()) {
      CompletableFuture.runAsync(() -> sync.syncNow(link.spaceId()));
    }
    var data = new HashMap<String, Object>(link.information());
    data.put("required_action", action);
    data.put("qr_payload", qrPayload);
    return ApiResponse.success(Map.of("link", data));
  }

  @RequestMapping(path = "/investments/trade-republic/sync/",
    method = RequestMethod.POST)
  public CompletableFuture<ApiResponse> syncNow(
    @RequestBody String payload, HttpServletResponse response
  ) {
    var spaceId = ApiRequestBody.of(payload, response).getUUID("space");
    return CompletableFuture.supplyAsync(() -> linkResponse(
      Optional.ofNullable(spaceId == null ? null : sync.syncNow(spaceId))));
  }

  @RequestMapping(path = "/investments/trade-republic/unlink/",
    method = RequestMethod.POST)
  public CompletableFuture<ApiResponse> unlink(
    @RequestBody String payload, HttpServletResponse response
  ) {
    UUID spaceId = ApiRequestBody.of(payload, response).getUUID("space");
    return spaceId == null ? ApiResponse.error(8310).future() :
      linkRepository.deleteById(spaceId).thenApply(_ -> ApiResponse.success());
  }

  private ApiResponse linkResponse(Optional<TradeRepublicLink> link) {
    var data = new HashMap<String, Object>();
    data.put("link", link.map(TradeRepublicLink::information).orElse(null));
    return ApiResponse.success(data);
  }
}
