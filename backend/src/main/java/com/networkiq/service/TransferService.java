package com.networkiq.service;

import com.networkiq.dto.TransferDto;
import com.networkiq.dto.TransferHistoryDto;
import java.util.List;

public interface TransferService {
    List<TransferDto> getAllTransfers();
    List<TransferDto> getTransfersByStatus(String status);
    List<TransferHistoryDto> getTransferHistory(Long transferId);
    TransferDto updateTransferStatus(Long transferId, String status, String username);
}
