package com.smarttravel.backend.features.itinerary.dto;

import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.util.List;

public class ItineraryRequestDto {
    @Size(max = 255)
    private String title;
    private LocalDate startDate;
    private LocalDate endDate;
    @Min(1) @Max(10)
    private Integer travelersCount;
    @Positive
    private Long maxBudgetVnd;
    @Pattern(regexp = "relaxed|balanced|packed")
    private String pace;
    @Size(max = 6)
    private List<@NotBlank String> preferredCategories;

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }
    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate endDate) { this.endDate = endDate; }
    public Integer getTravelersCount() { return travelersCount; }
    public void setTravelersCount(Integer travelersCount) { this.travelersCount = travelersCount; }
    public Long getMaxBudgetVnd() { return maxBudgetVnd; }
    public void setMaxBudgetVnd(Long maxBudgetVnd) { this.maxBudgetVnd = maxBudgetVnd; }
    public String getPace() { return pace; }
    public void setPace(String pace) { this.pace = pace; }
    public List<String> getPreferredCategories() { return preferredCategories; }
    public void setPreferredCategories(List<String> preferredCategories) { this.preferredCategories = preferredCategories; }
}
