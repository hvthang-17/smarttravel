import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'package:smarttravel_mobile/features/destination/presentation/widgets/destination_display.dart';
import 'package:smarttravel_mobile/features/destination/presentation/widgets/favorite_button.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:smarttravel_mobile/core/theme/app_theme.dart';
import 'package:smarttravel_mobile/features/destination/data/models/destination_model.dart';

class DestinationCard extends StatelessWidget {
  final DestinationModel destination;
  final String language;

  const DestinationCard({
    super.key,
    required this.destination,
    this.language = 'vi',
  });

  @override
  Widget build(BuildContext context) {
    final image = destinationImageUrl(destination.imageUrl);
    final id = destination.id;

    final (badgeBg, badgeText, fallbackIcon) = switch (destination.categoryCode) {
      'BEACH' => (AppTheme.lagoonSurface, const Color(0xFF145D50), Icons.beach_access),
      'CULTURE' => (const Color(0xFFF1E8F8), const Color(0xFF653485), Icons.account_balance),
      'FOOD' => (AppTheme.secondarySurface, AppTheme.secondaryCoral, Icons.restaurant),
      'CHECKIN' => (const Color(0xFFFBE9EA), const Color(0xFF913D50), Icons.photo_camera_outlined),
      'CAFE' => (const Color(0xFFF1E6DC), const Color(0xFF704525), Icons.coffee),
      'NIGHTLIFE' => (const Color(0xFFE7EAFE), const Color(0xFF3D4785), Icons.nightlife),
      _ => (AppTheme.primarySurface, AppTheme.seaDeep, Icons.place_outlined),
    };
    final fallback = ColoredBox(
      color: badgeBg,
      child: Center(child: Icon(fallbackIcon, color: badgeText, size: 36)),
    );

    return InkWell(
      onTap: destination.id == null ? null : () => context.push('/destinations/${destination.id}'),
      borderRadius: BorderRadius.circular(16),
      child: Container(
        decoration: BoxDecoration(
          color: Color.lerp(AppTheme.surfaceCard, badgeBg, .55),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: AppTheme.borderSubtle),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.04),
              blurRadius: 6,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        clipBehavior: Clip.antiAlias,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: Stack(
                fit: StackFit.expand,
                children: [
                  image != null
                      ? Image.network(
                          image,
                          fit: BoxFit.cover,
                          errorBuilder: (_, __, ___) => fallback,
                          loadingBuilder: (context, child, progress) {
                            if (progress == null) return child;
                            return Container(
                              color: AppTheme.surfaceSubtle,
                              child: const Center(
                                child: CircularProgressIndicator(strokeWidth: 2),
                              ),
                            );
                          },
                        )
                      : fallback,

                  if (id != null) Positioned(
                    top: 4,
                    right: 4,
                    child: Material(
                      color: Colors.white,
                      shape: const CircleBorder(),
                      child: FavoriteButton(id: id),
                    ),
                  ),
                ],
              ),
            ),

            Padding(
              padding: const EdgeInsets.all(10),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(
                      color: badgeBg,
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: AppText(
                      destinationCategoryName(destination, language),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                        color: badgeText,
                      ),
                    ),
                  ),
                  const SizedBox(height: 6),
                  AppText(
                    destinationName(destination, language),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.bold,
                      color: AppTheme.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 6),
                  AppText(formatDestinationPrice(destination.priceMinVnd, destination.priceMaxVnd),
                    maxLines: 2, overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontSize: 12, color: AppTheme.textSecondary)),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

}
