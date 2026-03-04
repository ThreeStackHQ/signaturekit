import Stripe from "stripe";
import { env } from "./env";

let _stripe: Stripe | null = null;

export function stripe(): Stripe {
  if (_stripe) return _stripe;
  _stripe = new Stripe(env().STRIPE_SECRET_KEY, {
    apiVersion: "2026-02-25.clover",
  });
  return _stripe;
}
