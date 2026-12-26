#![cfg(test)]

use super::*;
use soroban_sdk::{
    testutils::Address as _,
    token::{Client as TokenClient, StellarAssetClient},
    Address, Env,
};

struct Harness {
    env: Env,
    owner: Address,
    settlement: Address,
    customer: Address,
    asset_id: Address,
    contract_id: Address,
}

impl Harness {
    fn new() -> Self {
        let env = Env::default();
        env.mock_all_auths();

        let owner = Address::generate(&env);
        let settlement = Address::generate(&env);
        let customer = Address::generate(&env);
        let issuer = Address::generate(&env);

        let sac = env.register_stellar_asset_contract_v2(issuer);
        let asset_id = sac.address();
        let contract_id = env.register(SottoLinkRouter, ());

        let router = SottoLinkRouterClient::new(&env, &contract_id);
        router.init(&owner, &settlement, &asset_id);

        let token_admin = StellarAssetClient::new(&env, &asset_id);
        token_admin.mint(&customer, &100_000_0000); // 10,000.0000000

        Self {
            env,
            owner,
            settlement,
            customer,
            asset_id,
            contract_id,
        }
    }

    fn router(&self) -> SottoLinkRouterClient<'_> {
        SottoLinkRouterClient::new(&self.env, &self.contract_id)
    }

    fn token(&self) -> TokenClient<'_> {
        TokenClient::new(&self.env, &self.asset_id)
    }
}

#[test]
fn init_sets_state_and_rejects_reinit() {
    let h = Harness::new();
    let r = h.router();
    assert_eq!(r.owner(), h.owner);
    assert_eq!(r.settlement(), h.settlement);
    assert_eq!(r.asset(), h.asset_id);
    assert_eq!(r.balance(), 0);
    assert_eq!(r.total_swept(), 0);

    let err = r.try_init(&h.owner, &h.settlement, &h.asset_id);
    assert_eq!(err, Err(Ok(RouterError::AlreadyInitialized)));
}

#[test]
fn register_pay_partial_and_full_invoice() {
    let h = Harness::new();
    let r = h.router();

    r.register_invoice(&42, &50_0000000, &999_999);
    let inv = r.invoice(&42).unwrap();
    assert_eq!(inv.expected_amount, 50_0000000);
    assert_eq!(inv.received_amount, 0);

    // Duplicate registration rejected
    assert_eq!(
        r.try_register_invoice(&42, &50_0000000, &999_999),
        Err(Ok(RouterError::InvoiceAlreadyRegistered))
    );

    // Partial payment + completing payment
    assert_eq!(r.pay_invoice(&h.customer, &42, &20_0000000), 20_0000000);
    assert_eq!(r.pay_invoice(&h.customer, &42, &30_0000000), 50_0000000);
    assert_eq!(r.balance(), 50_0000000);
    assert_eq!(r.invoice(&42).unwrap().received_amount, 50_0000000);
}

#[test]
fn direct_sac_transfer_and_owner_sweep() {
    let h = Harness::new();
    let r = h.router();
    let tok = h.token();

    // Direct SAC transfer to contract (models CAP-84 W... payment arriving in contract balance)
    tok.transfer(&h.customer, &h.contract_id, &25_0000000);
    assert_eq!(r.balance(), 25_0000000);

    // Over-sweep rejected
    assert_eq!(r.try_sweep(&30_0000000), Err(Ok(RouterError::InsufficientBalance)));

    // Owner sweeps 20 units to settlement
    assert_eq!(r.sweep(&20_0000000), 20_0000000);
    assert_eq!(tok.balance(&h.settlement), 20_0000000);
    assert_eq!(r.balance(), 5_0000000);
    assert_eq!(r.total_swept(), 20_0000000);
}

#[test]
fn refund_enforces_cumulative_received_cap() {
    let h = Harness::new();
    let r = h.router();
    let tok = h.token();

    let start_bal = tok.balance(&h.customer);
    r.pay_invoice(&h.customer, &7, &40_0000000);
    assert_eq!(tok.balance(&h.customer), start_bal - 40_0000000);

    // Partial refund succeeds
    assert_eq!(r.refund(&h.customer, &7, &15_0000000), 15_0000000);
    // Refund exceeding remaining received is rejected
    assert_eq!(
        r.try_refund(&h.customer, &7, &26_0000000),
        Err(Ok(RouterError::RefundExceedsReceived))
    );
    // Exact remaining refund succeeds
    assert_eq!(r.refund(&h.customer, &7, &25_0000000), 40_0000000);
    assert_eq!(tok.balance(&h.customer), start_bal);
}

#[test]
fn update_settlement_and_invalid_inputs() {
    let h = Harness::new();
    let r = h.router();

    assert_eq!(r.try_register_invoice(&0, &100, &10), Err(Ok(RouterError::InvalidInvoiceId)));
    assert_eq!(r.try_register_invoice(&1, &0, &10), Err(Ok(RouterError::InvalidAmount)));
    assert_eq!(r.try_pay_invoice(&h.customer, &0, &10), Err(Ok(RouterError::InvalidInvoiceId)));
    assert_eq!(r.try_pay_invoice(&h.customer, &1, &-5), Err(Ok(RouterError::InvalidAmount)));
    assert_eq!(r.try_sweep(&0), Err(Ok(RouterError::InvalidAmount)));

    let new_dest = Address::generate(&h.env);
    r.update_settlement(&new_dest);
    assert_eq!(r.settlement(), new_dest);
}

#[test]
fn uninitialized_contract_rejects_reads_and_mutations() {
    let env = Env::default();
    env.mock_all_auths();
    let id = env.register(SottoLinkRouter, ());
    let r = SottoLinkRouterClient::new(&env, &id);
    assert_eq!(r.try_owner(), Err(Ok(RouterError::NotInitialized)));
    assert_eq!(r.try_balance(), Err(Ok(RouterError::NotInitialized)));
    assert_eq!(r.try_sweep(&10), Err(Ok(RouterError::NotInitialized)));
}
