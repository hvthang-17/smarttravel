import 'package:flutter/material.dart';
import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'package:smarttravel_mobile/core/theme/app_theme.dart';

import '../../../data/models/destination_review.dart';

class DestinationReviewCard extends StatelessWidget {
  const DestinationReviewCard({
    super.key,
    required this.review,
    this.ownerName,
    this.reportAction,
  });

  final DestinationReview review;
  final String? ownerName;
  final Widget? reportAction;

  @override
  Widget build(BuildContext context) {
    final name = (review.authorName ?? ownerName)?.trim() ?? '';
    final comment = review.comment?.trim() ?? '';
    final text = Theme.of(context).textTheme;
    final date = MaterialLocalizations.of(context).formatShortDate(review.createdAt.toLocal());
    return DecoratedBox(
      decoration: BoxDecoration(
        color: AppTheme.bgCanvas,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppTheme.borderSubtle),
      ),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            ExcludeSemantics(
              child: CircleAvatar(
                radius: 20,
                backgroundColor: AppTheme.primarySurface,
                foregroundColor: AppTheme.seaDeep,
                child: name.isEmpty
                    ? const Icon(Icons.person_outline, size: 20)
                    : Text(name.characters.first.toUpperCase(), maxLines: 1,
                        overflow: TextOverflow.clip),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(name.isEmpty ? AppLanguage.text(context, 'Người đánh giá') : name,
                style: text.titleSmall),
              const SizedBox(height: 2),
              Text(date, style: text.bodySmall?.copyWith(color: AppTheme.textSecondary)),
            ])),
          ]),
          const SizedBox(height: 8),
          Semantics(
            label: AppLanguage.text(context, '${review.rating}/5 sao'),
            child: ExcludeSemantics(
              child: Wrap(children: [
                for (var star = 1; star <= 5; star++)
                  Icon(star <= review.rating ? Icons.star_rounded : Icons.star_outline_rounded,
                    size: 20, color: AppTheme.secondaryCoral),
              ]),
            ),
          ),
          if (comment.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(comment, style: text.bodyMedium),
          ],
          if (reportAction != null)
            Align(alignment: AlignmentDirectional.centerEnd, child: reportAction),
        ]),
      ),
    );
  }
}
