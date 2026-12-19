package de.lukasbreuer.clarity.api.owner.passkey;

import de.lukasbreuer.clarity.api.database.DatabaseRepository;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

@Repository
public interface PasskeyRepository extends DatabaseRepository<Passkey, UUID> {
  @Async
  CompletableFuture<Optional<Passkey>> findByCredentialId(String credentialId);
}