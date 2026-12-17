export interface OrderCompletedEvent {
  orderId: string;
  userId: number;
  productId: number;
  quantity: number;
  pointsEarned: number;
}
