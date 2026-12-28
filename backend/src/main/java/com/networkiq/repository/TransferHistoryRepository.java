package com.networkiq.repository;

import com.networkiq.model.TransferHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface TransferHistoryRepository extends JpaRepository<TransferHistory, Long> {
    List<TransferHistory> findByTransferIdOrderByCreatedAtDesc(Long transferId);

    @Query("SELECT h FROM TransferHistory h LEFT JOIN FETCH h.performedBy WHERE h.transfer.id = :transferId ORDER BY h.createdAt DESC")
    List<TransferHistory> findByTransferIdWithDetails(@Param("transferId") Long transferId);
}
