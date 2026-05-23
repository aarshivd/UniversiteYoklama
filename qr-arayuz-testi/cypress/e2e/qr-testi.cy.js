describe('QR Kod Okutma Sistemi Testleri', () => {

  it('Öğrenci geçerli bir QR okuttuğunda sisteme giriş yapabilmeli', () => {
    // 1. Projenin çalıştığı lokal adrese veya canlı adrese git
    // ÖNEMLİ: Kendi projenin portunu buraya yazmalısın (örn: http://localhost:5173 veya 3000)
    cy.visit('http://localhost:5173'); 

    // 2. Sayfanın doğru yüklendiğini kontrol et
    // Projende 'QR Okut' gibi bir buton/başlık varsa onu buraya yaz
    cy.contains('Taramayı Başlat').should('be.visible');

    // 3. QR Oku İşlemini Simüle Etme
    // Senaryo A: Eğer projende QR verisini arkada tutan gizli bir input varsa:
    // cy.get('input#qr-veri-alani').invoke('val', 'OGRENCINO:123456').trigger('change');
    
    // Senaryo B: Sadece okutma butonuna basıldığını test etmek istiyorsan:
    // cy.get('#qr-okut-butonu').click();

    // 4. Doğrulama (Assertion) - İşlem sonrası ne olmasını bekliyoruz?
    // Ekranda "Başarılı", "Yoklama Alındı" veya "Hoş Geldiniz" gibi bir yazı çıkmalı
    cy.contains('Başarıyla kaydedildi').should('be.visible');
  });

});