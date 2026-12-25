/** Sunucu hatalarını kullanıcıya anlaşılır Türkçe ile gösterir. */
export function hataMesaji(hata: unknown): string {
  const h = hata as { code?: string; message?: string; status?: number } | null;
  // Veritabanı fonksiyonlarımızın kullanıcıya yazdığı mesajlar.
  if (h?.code === 'P0001' && h.message) return h.message;
  if (h?.code === 'otp_expired') return 'Kod yanlış ya da süresi dolmuş.';
  if (h?.status === 429 || h?.code === 'over_sms_send_rate_limit') return 'Çok sık denedin. Biraz bekleyip tekrar dene.';
  if (/maximum allowed size/i.test(h?.message ?? '')) return 'Dosya çok büyük. Fotoğraf en fazla 5 MB, belge 10 MB olabilir.';
  if (/mime type/i.test(h?.message ?? '')) return 'Bu dosya türü kabul edilmiyor. PDF, Excel, CSV ya da resim seç.';
  if (/network|fetch/i.test(h?.message ?? '')) return 'İnternet bağlantını kontrol et.';
  return 'Bir sorun oldu. Tekrar dene.';
}
