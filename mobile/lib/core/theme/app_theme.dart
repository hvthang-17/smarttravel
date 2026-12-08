import 'package:flutter/material.dart';

class AppTheme {
  // Brand Primary & Accent
  static const Color primaryBlue = Color(0xFF0077B6);
  static const Color seaDeep = Color(0xFF075985);
  static const Color primaryHover = Color(0xFF0096C7);
  static const Color primarySurface = Color(0xFFEDF6F9);
  static const Color lagoonSurface = Color(0xFFDCEFEA);
  static const Color secondaryCoral = Color(0xFFAD5300);
  static const Color secondaryHover = Color(0xFFE76F51);
  static const Color secondarySurface = Color(0xFFFFF3E0);

  // Neutral Palette
  static const Color bgCanvas = Color(0xFFEAF4F3);
  static const Color surfaceCard = Color(0xFFFFFFFF);
  static const Color surfaceSubtle = Color(0xFFE1EEEC);
  static const Color borderSubtle = Color(0xFFCCDCD9);
  static const Color borderStrong = Color(0xFF829D9B);

  // Text Colors
  static const Color textPrimary = Color(0xFF0F172A);
  static const Color textSecondary = Color(0xFF475569);
  static const Color textMuted = Color(0xFF64748B);

  // Status Colors
  static const Color statusSuccess = Color(0xFF177568);
  static const Color statusWarning = Color(0xFF866200);
  static const Color statusError = Color(0xFFB83D2C);

  static ThemeData get lightTheme {
    return ThemeData(
      useMaterial3: true,
      scaffoldBackgroundColor: bgCanvas,
      colorScheme: const ColorScheme.light(
        primary: primaryBlue,
        onPrimary: Colors.white,
        primaryContainer: lagoonSurface,
        onPrimaryContainer: seaDeep,
        secondary: secondaryCoral,
        onSecondary: Colors.white,
        secondaryContainer: secondarySurface,
        onSecondaryContainer: secondaryCoral,
        surface: surfaceCard,
        surfaceContainerLow: bgCanvas,
        surfaceContainer: surfaceSubtle,
        outline: borderStrong,
        outlineVariant: borderSubtle,
        onSurface: textPrimary,
        error: statusError,
      ),
      appBarTheme: const AppBarTheme(
        centerTitle: true,
        elevation: 0,
        backgroundColor: bgCanvas,
        surfaceTintColor: Colors.transparent,
        iconTheme: IconThemeData(color: textPrimary),
        titleTextStyle: TextStyle(
          color: seaDeep,
          fontSize: 18,
          fontWeight: FontWeight.bold,
        ),
      ),
      chipTheme: const ChipThemeData(
        backgroundColor: surfaceCard,
        selectedColor: lagoonSurface,
        secondarySelectedColor: lagoonSurface,
        checkmarkColor: seaDeep,
        side: BorderSide(color: borderStrong),
      ),
      cardTheme: CardThemeData(
        elevation: 0,
        color: surfaceCard,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: const BorderSide(color: borderSubtle, width: 1),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: primaryBlue,
          foregroundColor: Colors.white,
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          textStyle: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: primaryBlue,
          side: const BorderSide(color: primaryBlue, width: 1.5),
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          textStyle: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15),
        ),
      ),
    );
  }
}
