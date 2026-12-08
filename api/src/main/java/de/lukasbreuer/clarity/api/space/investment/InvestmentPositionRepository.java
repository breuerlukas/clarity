package de.lukasbreuer.clarity.api.space.investment;

import de.lukasbreuer.clarity.api.database.DatabaseRepository;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

@Repository
public interface InvestmentPositionRepository
  extends DatabaseRepository<InvestmentPosition, UUID> {
  @Async
  CompletableFuture<List<InvestmentPosition>> findBySpaceIdOrderByCreatedAt(
    UUID spaceId);

  @Async
  CompletableFuture<Boolean> existsBySpaceId(UUID spaceId);
}