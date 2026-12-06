/**
 * Mağaza arka ucu: App Store ya da Google Play ile konuşan ince katman. Ekranlar satın alma
 * kütüphanesini doğrudan çağırmaz; yalnızca services/store'u kullanır.
 */

/** Tamamlanmış bir satın alım. `productId` mağaza kimliğidir (önekli). */
export interface StorePurchase {
  productId: string;
  /** Mağazanın işlem kimliği. */
  transactionId: string;
}

export type ProductKind = 'in-app' | 'subs';

export interface StoreProductRef {
  id: string;
  type: ProductKind;
}

export interface StorePrice {
  /** Kullanıcının para birimiyle, mağazanın biçimlendirdiği fiyat. */
  display: string;
  /** Sayısal değer (yıllık kazanç hesabı için); bilinmiyorsa null. */
  amount: number | null;
}

export type BuyResult = { status: 'purchased' } | { status: 'cancelled' } | { status: 'pending' } | { status: 'failed' };

/**
 * Satın alım teslimi: ürün sahiplik listesine yazılır. Arka uç işlemi ancak bu söz
 * tamamlandıktan sonra bitirir (finish). Uygulama arada kapanırsa işlem bir sonraki
 * açılışta yeniden gelir.
 */
export type Deliver = (purchase: StorePurchase) => Promise<void>;

export interface StoreBackend {
  /** Taklit mağaza mı (geliştirme)? */
  readonly simulated: boolean;
  /** Bağlanır ve satın alım dinleyicisini kurar. Bağlanamazsa `false`. */
  connect(deliver: Deliver): Promise<boolean>;
  /** Mağaza kimliği → fiyat. Bulunamayan ürünler haritada yoktur. */
  prices(products: readonly StoreProductRef[]): Promise<Record<string, StorePrice>>;
  buy(product: StoreProductRef): Promise<BuyResult>;
  /** Sahip olunan kalıcı ürünler ve etkin abonelikler. Okunamazsa `null`. */
  owned(): Promise<StorePurchase[] | null>;
  /**
   * Cihazdaki satın alma kaydını mağazayla eşitler ("Satın alımları geri yükle").
   * Yalnızca kullanıcı istediğinde çağrılır: iOS'ta hesap şifresi sorulabilir.
   */
  sync(): Promise<boolean>;
}
