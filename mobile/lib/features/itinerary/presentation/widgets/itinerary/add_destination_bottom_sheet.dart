import 'dart:async';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'package:smarttravel_mobile/core/utils/vietnamese_currency.dart';
import 'package:smarttravel_mobile/core/theme/app_theme.dart';
import 'package:smarttravel_mobile/features/destination/data/models/destination_model.dart';
import 'package:smarttravel_mobile/features/destination/data/models/discovery_models.dart';
import 'package:smarttravel_mobile/features/destination/presentation/widgets/destination_display.dart';

typedef DestinationPageLoader = Future<DiscoveryPage> Function(String search, int page, CancelToken cancelToken);

class AddDestinationBottomSheet extends StatefulWidget {
  final int dayNumber;
  final bool replacing;
  final Set<int> excludedIds;
  final DestinationPageLoader loadPage;
  final ValueChanged<DestinationModel> onSelectDestination;

  const AddDestinationBottomSheet({super.key, required this.dayNumber,
    this.replacing = false, this.excludedIds = const {}, required this.loadPage,
    required this.onSelectDestination});

  static Future<void> show({required BuildContext context, required int dayNumber,
    bool replacing = false, Set<int> excludedIds = const {}, required DestinationPageLoader loadPage,
    required ValueChanged<DestinationModel> onSelectDestination}) => showModalBottomSheet<void>(
      context: context, isScrollControlled: true, useSafeArea: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (_) => AddDestinationBottomSheet(dayNumber: dayNumber, replacing: replacing,
        excludedIds: excludedIds, loadPage: loadPage, onSelectDestination: onSelectDestination));

  @override
  State<AddDestinationBottomSheet> createState() => _AddDestinationBottomSheetState();
}

class _AddDestinationBottomSheetState extends State<AddDestinationBottomSheet> {
  final _search = TextEditingController();
  final _scroll = ScrollController();
  final _items = <int, DestinationModel>{};
  final _seen = <int>{};
  Timer? _debounce;
  CancelToken? _cancel;
  String _query = '';
  int _page = 0;
  int _generation = 0;
  bool _loading = false;
  bool _hasNext = true;
  bool _failed = false;

  @override
  void initState() {
    super.initState();
    _scroll.addListener(() {
      if (_scroll.position.extentAfter < 200) _load();
    });
    _load();
  }

  void _searchChanged(String value) {
    _debounce?.cancel();
    _cancel?.cancel();
    _generation++;
    setState(() {
      _query = value.trim();
      _items.clear();
      _seen.clear();
      _page = 0;
      _hasNext = true;
      _loading = false;
      _failed = false;
    });
    _debounce = Timer(const Duration(milliseconds: 300), () {
      _debounce = null;
      if (_scroll.hasClients) _scroll.jumpTo(0);
      _load();
    });
  }

  Future<void> _load({bool retry = false}) async {
    if (_loading || !_hasNext || (_failed && !retry) || _debounce != null) return;
    final generation = _generation;
    final cancel = _cancel = CancelToken();
    setState(() { _loading = true; _failed = false; });
    var loadMore = false;
    try {
      final result = await widget.loadPage(_query, _page, cancel);
      if (!mounted || generation != _generation || cancel.isCancelled) return;
      var added = 0;
      for (final item in result.items) {
        final id = item.id;
        if (id == null || id <= 0) throw const FormatException('Địa điểm thiếu định danh');
        if (_seen.add(id)) added++;
        if (!widget.excludedIds.contains(id)) _items[id] = item;
      }
      if (result.hasNext && added == 0) throw const FormatException('Trang địa điểm lặp lại');
      _hasNext = result.hasNext;
      _page++;
      loadMore = _items.isEmpty && _hasNext;
    } catch (_) {
      if (!mounted || generation != _generation || cancel.isCancelled) return;
      _failed = true;
    } finally {
      if (mounted && generation == _generation && !cancel.isCancelled) {
        setState(() => _loading = false);
      }
    }
    if (loadMore) _load();
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _cancel?.cancel();
    _search.dispose();
    _scroll.dispose();
    super.dispose();
  }

  Widget _footer() {
    if (_loading) return const Padding(padding: EdgeInsets.all(24), child: Center(child: CircularProgressIndicator()));
    if (_failed) { return Padding(padding: const EdgeInsets.all(16), child: Column(children: [
      const AppText('Không tải được địa điểm. Hãy thử lại.'),
      TextButton(onPressed: () => _load(retry: true), child: const AppText('Thử lại')),
    ])); }
    if (_hasNext) return TextButton(onPressed: _load, child: const AppText('Tải thêm địa điểm'));
    if (_items.isEmpty) return const Padding(padding: EdgeInsets.all(24), child: Center(child: AppText('Không có địa điểm khả dụng.')));
    return const SizedBox(height: 16);
  }

  @override
  Widget build(BuildContext context) {
    final media = MediaQuery.of(context);
    final items = _items.values.toList();
    return Padding(
      padding: EdgeInsets.only(bottom: media.viewInsets.bottom),
      child: SizedBox(height: (media.size.height * 0.8 - media.viewInsets.bottom).clamp(200.0, media.size.height),
        child: SafeArea(top: false, child: Column(children: [
          Padding(padding: const EdgeInsets.fromLTRB(16, 8, 8, 0), child: Row(children: [
            Expanded(child: AppText(widget.replacing ? 'Chọn địa điểm thay thế' : 'Thêm điểm đến vào Ngày ${widget.dayNumber}',
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppTheme.textPrimary))),
            IconButton(tooltip: AppLanguage.text(context, 'Đóng'), onPressed: () => Navigator.of(context).pop(), icon: const Icon(Icons.close)),
          ])),
          Padding(padding: const EdgeInsets.all(16), child: TextField(
            controller: _search, onChanged: _searchChanged, textInputAction: TextInputAction.search,
            maxLength: 180, decoration: InputDecoration(labelText: AppLanguage.text(context, 'Tìm địa điểm'), counterText: '',
              prefixIcon: const Icon(Icons.search), suffixIcon: _search.text.isEmpty ? null : IconButton(
                tooltip: AppLanguage.text(context, 'Xóa tìm kiếm'), icon: const Icon(Icons.clear),
                onPressed: () { _search.clear(); _searchChanged(''); })),
          )),
          Expanded(child: ListView.separated(controller: _scroll,
            keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
            itemCount: items.length + 1, separatorBuilder: (_, index) => const Divider(height: 1),
            itemBuilder: (ctx, index) {
              if (index == items.length) return _footer();
              final d = items[index];
              final price = d.priceMaxVnd != null ? '${formatVndAmount(d.priceMaxVnd!)} đ/khách'
                : d.priceMinVnd != null ? 'Từ ${formatVndAmount(d.priceMinVnd!)} đ/khách' : 'Chưa rõ giá';
              final duration = d.suggestedVisitDurationMinutes ?? d.visitDurationMinutes;
              final language = AppLanguage.code(context);
              return ListTile(title: Text(destinationName(d, language), style: const TextStyle(fontWeight: FontWeight.w500)),
                subtitle: Text('${destinationCategoryName(d, language)} · ${AppLanguage.text(context, price)}${duration == null ? '' : ' · $duration ${AppLanguage.text(context, 'phút')}'}',
                  style: const TextStyle(fontSize: 12, color: AppTheme.textMuted)),
                trailing: const Icon(Icons.add_circle_outline, color: AppTheme.primaryBlue),
                onTap: () { Navigator.of(ctx).pop(); widget.onSelectDestination(d); });
            })),
        ])),
      ),
    );
  }
}
