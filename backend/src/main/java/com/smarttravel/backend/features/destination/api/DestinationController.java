package com.smarttravel.backend.features.destination.api;

import com.smarttravel.backend.common.ApiResponse;
import com.smarttravel.backend.common.ImageUploadService;
import com.smarttravel.backend.features.destination.dto.DestinationDto;
import com.smarttravel.backend.features.destination.service.DestinationService;
import com.smarttravel.backend.features.destination.dto.CatalogDestinationPage;
import com.smarttravel.backend.features.destination.service.DestinationCatalogQuery;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.*;

@RestController
@RequestMapping("/api/v1/destinations")
public class DestinationController {

    private final DestinationService destinationService;
    private final DestinationCatalogQuery catalog;
    private final ImageUploadService imageUploadService;
    private final com.smarttravel.backend.features.destination.service.DestinationStatusService statusService;

    public DestinationController(DestinationService destinationService, DestinationCatalogQuery catalog, ImageUploadService imageUploadService,
            com.smarttravel.backend.features.destination.service.DestinationStatusService statusService) {
        this.destinationService = destinationService;
        this.catalog = catalog;
        this.statusService = statusService;
        this.imageUploadService = imageUploadService;
    }

    @GetMapping
    public ApiResponse<List<DestinationDto>> getDestinations(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "100") int size) {
        return ApiResponse.success(catalog.page(category, categoryId, status, search, "DEFAULT", page, size).items());
    }

    @GetMapping("/page")
    public ApiResponse<CatalogDestinationPage> page(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "DEFAULT") String sort,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.success(catalog.page(category, categoryId, status, search, sort, page, size));
    }

    @GetMapping("/stats")
    public ApiResponse<CatalogDestinationPage.Stats> stats() {
        return ApiResponse.success(catalog.stats());
    }

    @GetMapping("/{id}")
    public ApiResponse<DestinationDto> getDestinationById(@PathVariable Long id) {
        return ApiResponse.success(destinationService.getDestinationById(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<DestinationDto> createDestination(@Valid @RequestBody DestinationDto dto) {
        return ApiResponse.success(destinationService.createDestination(dto), "Destination created successfully");
    }

    @PutMapping("/{id}")
    public ApiResponse<DestinationDto> updateDestination(
            @PathVariable Long id,
            @Valid @RequestBody DestinationDto dto) {
        return ApiResponse.success(destinationService.updateDestination(id, dto), "Destination updated successfully");
    }

    @PatchMapping("/{id}/status")
    public ApiResponse<DestinationDto> updateStatus(@PathVariable Long id,
            @Valid @RequestBody com.smarttravel.backend.common.CatalogStatusRequest request) {
        return ApiResponse.success(statusService.updateStatus(id, request));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> deleteDestination(@PathVariable Long id) {
        destinationService.deleteDestination(id);
        return ApiResponse.success(null, "Đã ẩn địa điểm; giữ nguyên review và lịch trình đã lưu");
    }

    @PostMapping("/upload-image")
    public ResponseEntity<ApiResponse<Map<String, String>>> uploadImage(@RequestParam("file") MultipartFile file) throws IOException {
        return ResponseEntity.ok(ApiResponse.success(imageUploadService.store(file, "destinations"), "Tải ảnh lên thành công"));
    }

    @PostMapping("/upload-images")
    public ResponseEntity<ApiResponse<List<String>>> uploadMultipleImages(@RequestParam("files") List<MultipartFile> files) throws IOException {
        return ResponseEntity.ok(ApiResponse.success(imageUploadService.storeAll(files, "destinations"), "Tải ảnh lên thành công"));
    }
}
