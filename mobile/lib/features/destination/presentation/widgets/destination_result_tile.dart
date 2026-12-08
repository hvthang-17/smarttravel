import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:smarttravel_mobile/core/theme/app_theme.dart';
import '../../data/models/destination_model.dart';
import 'destination_display.dart';
import 'favorite_button.dart';

class DestinationResultTile extends StatelessWidget {
  const DestinationResultTile(
      {super.key, required this.destination, required this.language});
  final DestinationModel destination;
  final String language;

  @override
  Widget build(BuildContext context) {
    final id = destination.id;
    final url = destinationImageUrl(destination.imageUrl);
    final placeholder = Container(
      width: 52,
      height: 52,
      decoration: BoxDecoration(
          color: AppTheme.lagoonSurface,
          borderRadius: BorderRadius.circular(8)),
      child: const Icon(Icons.place_outlined, color: AppTheme.seaDeep),
    );
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      clipBehavior: Clip.antiAlias,
      child: ListTile(
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        leading: url == null
            ? placeholder
            : ClipRRect(
                borderRadius: BorderRadius.circular(8),
                child: Image.network(url,
                    width: 52,
                    height: 52,
                    fit: BoxFit.cover,
                    errorBuilder: (_, __, ___) => placeholder),
              ),
        title: Text(destinationName(destination, language),
            style: const TextStyle(fontWeight: FontWeight.w600),
            maxLines: 2,
            overflow: TextOverflow.ellipsis),
        subtitle: AppText(
            '${destinationCategoryName(destination, language)} · ${formatDestinationPrice(destination.priceMinVnd, destination.priceMaxVnd)}'),
        trailing: id == null ? null : FavoriteButton(id: id),
        onTap: id == null ? null : () => context.push('/destinations/$id'),
      ),
    );
  }
}
