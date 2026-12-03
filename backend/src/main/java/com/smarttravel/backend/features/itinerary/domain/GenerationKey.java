package com.smarttravel.backend.features.itinerary.domain;

public final class GenerationKey {
    public static final String REGEX = "[a-z0-9_-]{1,64}";
    private static final java.util.regex.Pattern PATTERN = java.util.regex.Pattern.compile(REGEX);

    private GenerationKey() {}

    public static void require(String value) {
        if (value == null || !PATTERN.matcher(value).matches()) {
            throw new IllegalArgumentException("Generation key cần 1–64 ký tự a-z, 0-9, _ hoặc -");
        }
    }
}
