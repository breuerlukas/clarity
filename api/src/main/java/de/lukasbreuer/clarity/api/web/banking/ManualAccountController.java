package de.lukasbreuer.clarity.api.web.banking;

import de.lukasbreuer.clarity.api.banking.account.BankAccount;
import de.lukasbreuer.clarity.api.banking.account.BankAccountRepository;
import de.lukasbreuer.clarity.api.banking.connection.BankConnection;
import de.lukasbreuer.clarity.api.banking.connection.BankConnectionRepository;
import de.lukasbreuer.clarity.api.space.SpaceRepository;
import de.lukasbreuer.clarity.api.web.request.ApiRequestBody;
import de.lukasbreuer.clarity.api.web.response.ApiResponse;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;

/**
 * Accounts the owner keeps by hand, for money no bank connection reads: one
 * is created with its balance, and the balance is all that changes later.
 * It is removed like any connection. Error codes: 5001 unknown space, 2004
 * unknown account or one a bank feeds, 2005 a name is missing or the
 * balance is not an amount.
 */
@RestController
@RequiredArgsConstructor
public final class ManualAccountController {
  private final BankConnectionRepository connectionRepository;
  private final BankAccountRepository accountRepository;
  private final SpaceRepository spaceRepository;

  @RequestMapping(path = "/accounts/manual/create/",
    method = RequestMethod.POST)
  public CompletableFuture<ApiResponse> create(
    @RequestBody String payload, HttpServletResponse response
  ) {
    var body = ApiRequestBody.of(payload, response);
    var spaceId = body.getUUID("space");
    var draft = ManualAccountDraft.parse(body);
    if (spaceId == null) {
      return ApiResponse.error(5001).future();
    }
    if (draft.isEmpty()) {
      return ApiResponse.error(2005).future();
    }
    return spaceRepository.existsById(spaceId)
      .thenCompose(exists -> exists ?
        save(draft.get(), draft.get().connection(spaceId)) :
        ApiResponse.error(5001).future());
  }

  private CompletableFuture<ApiResponse> save(
    ManualAccountDraft draft, BankConnection connection
  ) {
    return connectionRepository.save(connection)
      .thenCompose(_ -> accountRepository.save(draft.account(connection)))
      .thenApply(_ -> ApiResponse.success());
  }

  @RequestMapping(path = "/accounts/manual/balance/",
    method = RequestMethod.POST)
  public CompletableFuture<ApiResponse> changeBalance(
    @RequestBody String payload, HttpServletResponse response
  ) {
    var body = ApiRequestBody.of(payload, response);
    var accountId = body.getUUID("id");
    var balance = ManualAccountDraft.balance(body);
    if (accountId == null) {
      return ApiResponse.error(2004).future();
    }
    if (balance.isEmpty()) {
      return ApiResponse.error(2005).future();
    }
    return accountRepository.findById(accountId)
      .thenCompose(account -> changeBalance(account, balance.get()));
  }

  private CompletableFuture<ApiResponse> changeBalance(
    Optional<BankAccount> account, BigDecimal balance
  ) {
    if (account.isEmpty()) {
      return ApiResponse.error(2004).future();
    }
    return connectionRepository.findById(account.get().connectionId())
      .thenCompose(connection -> connection
        .filter(BankConnection::isManual).isPresent() ?
        saveBalance(account.get(), balance) :
        ApiResponse.error(2004).future());
  }

  private CompletableFuture<ApiResponse> saveBalance(
    BankAccount account, BigDecimal balance
  ) {
    account.updateBalance(balance);
    return accountRepository.save(account)
      .thenApply(_ -> ApiResponse.success());
  }
}