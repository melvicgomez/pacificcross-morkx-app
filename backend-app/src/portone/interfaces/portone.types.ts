export interface PortoneEnvelope<T> {
  content: T;
  message?: string;
  status_code: string;
  status_reason: string;
}

export interface PortoneAuthToken {
  token: string;
  expires_in: number;
}

export interface PortonePaymentLinkResponse {
  payment_link_ref: string;
  payment_link: string;
}

export interface PortonePaymentLinkTransactionSummary {
  channelOrderRef: string;
  createdAt: string;
  merchantOrderRef: string;
  status: string;
  statusCode: string;
  statusReason: string;
}

export interface PortonePaymentLinkStatus {
  merchantOrderRef: string;
  paymentLinkRef: string;
  status: string;
  transactionsList: PortonePaymentLinkTransactionSummary[];
}

export interface PortoneTransactionStatus {
  order_ref: string;
  channel_order_ref: string;
  status: string;
}

export interface PortoneTransactionDetails {
  currency: string;
  amount: number;
  order_ref: string;
  channel_order_ref: string;
  merchant_order_ref: string;
  country_code: string;
  status: string;
  channel_key: string;
  channel_name: string;
  method_name: string;
  buyer_name?: string;
  buyer_email?: string;
  buyer_phone?: string;
  date: string;
  is_refund_allowed: boolean;
  is_multi_refund_allowed: boolean;
  refund_completed: boolean;
  refund_status?: string;
  payment_link_ref?: string;
  description?: string;
  [key: string]: unknown;
}

export interface PortoneRefundEntry {
  refund_date: string;
  refund_id: string;
  psp_refund_id: string;
  amount: number;
  currency: string;
  refund_status: string;
  refund_type: string;
  refund_reason: string;
}

export interface PortoneRefundResponse {
  amountToRefund: number;
  refundDetails: PortoneRefundEntry[];
}
