part of '../trip_wizard_screen.dart';

extension _WizardRecoveryWidgets on _TripWizardScreenState {
  Widget _draftRecoveryScreen() => Scaffold(
        appBar: AppBar(title: const AppText('Bản nhập chuyến đi')),
        body: SafeArea(
            child: Padding(
                padding: const EdgeInsets.all(16),
                child: _loadingDraft
                    ? const Center(child: CircularProgressIndicator())
                    : Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                            AppText(_draftNotice ??
                                'Có bản nhập chưa hoàn tất của tài khoản này trên máy. Đây chưa phải chuyến đã lưu trên máy chủ.'),
                            const SizedBox(height: 16),
                            if (_savedDraft?['unreadable'] != true)
                              FilledButton(
                                  onPressed: _restoreDraft,
                                  child: const AppText('Khôi phục bản nhập')),
                            TextButton(
                                onPressed: _discardDraft,
                                child: const AppText('Bỏ bản nhập')),
                          ]))),
      );

  Widget _draftStatusBanner() => ConstrainedBox(
      constraints: const BoxConstraints(maxHeight: 160),
      child: SingleChildScrollView(
          child: Padding(
              padding: const EdgeInsets.all(12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (_draftNotice != null) AppText(_draftNotice!),
                  if (_pendingRequest != null && _resolvedTripId == null)
                    const AppText(
                        'Yêu cầu đang chờ dùng bản nhập lúc gửi. Các thay đổi sau đó chưa được gửi lên máy chủ.'),
                  if (_resolvedTripId != null)
                    const AppText(
                        'Yêu cầu này đã có chuyến trên máy chủ. Kiểm tra kết quả để mở lại chuyến.'),
                  if (_pendingRequest != null)
                    Wrap(spacing: 8, children: [
                      TextButton(
                          onPressed: _submitting ? null : _recoverPending,
                          child: const AppText('Kiểm tra kết quả')),
                      TextButton(
                          onPressed: _submitting ? null : _abandonPending,
                          child: const AppText('Bỏ yêu cầu đang chờ')),
                    ]),
                ],
              ))));
}
