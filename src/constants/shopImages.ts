import { ImageSourcePropType } from 'react-native';

export const USER_AVATAR_IMAGE: ImageSourcePropType = require('../../assets/images/shops/avatar.jpg');

const SUPERSTORE_IMG: ImageSourcePropType = require('../../assets/images/shops/superstore.jpg');
const PETTY_SHOP_IMG: ImageSourcePropType = require('../../assets/images/shops/petty_shop.jpg');
const PLUMBER_IMG: ImageSourcePropType = require('../../assets/images/shops/plumber.jpg');

export function getShopThumbnail(shopId: string, subType: string, category: string): ImageSourcePropType | null {
  if (shopId === 'shop-1' || subType.toLowerCase().includes('superstore')) {
    return SUPERSTORE_IMG;
  }
  if (shopId === 'shop-2' || subType.toLowerCase().includes('petty')) {
    return PETTY_SHOP_IMG;
  }
  if (shopId === 'shop-10' || category === 'plumbers') {
    return PLUMBER_IMG;
  }
  return null;
}
