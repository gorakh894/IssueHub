package com.issuehub.repository;

import com.issuehub.model.Issue.Priority;
import com.issuehub.model.SlaPolicy;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface SlaPolicyRepository extends MongoRepository<SlaPolicy, String> {
    Optional<SlaPolicy> findByPriority(Priority priority);
}
