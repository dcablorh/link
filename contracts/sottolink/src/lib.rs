#![no_std]

use soroban_sdk::{
    contract, contracterror, contractimpl, contracttype, symbol_short, token, Address, Env,
};

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum RouterError {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    InvalidAmount = 3,
    InvalidInvoiceId = 4,
    InvoiceAlreadyRegistered = 5,
    InsufficientBalance = 6,
    RefundExceedsReceived = 7,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct InvoiceState {
    pub expected_amount: i128,
    pub received_amount: i128,
    pub refunded_amount: i128,
    pub expires_at_ledger: u32,
}

#[contracttype]
#[derive(Clone)]
enum DataKey {
    Owner,
    Settlement,
    Asset,
    TotalSwept,
    Invoice(u64),
}

const INSTANCE_LIFETIME_THRESHOLD: u32 = 17_280; // ~1 day
const INSTANCE_BUMP_AMOUNT: u32 = 518_400; // ~30 days

fn bump_instance(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(INSTANCE_LIFETIME_THRESHOLD, INSTANCE_BUMP_AMOUNT);
}

fn require_owner(env: &Env) -> Result<Address, RouterError> {
    let owner: Address = env
        .storage()
        .instance()
        .get(&DataKey::Owner)
        .ok_or(RouterError::NotInitialized)?;
    owner.require_auth();
    bump_instance(env);
    Ok(owner)
}

#[contract]
pub struct SottoLinkRouter;

#[contractimpl]
impl SottoLinkRouter {
    /// One-time initialization of the merchant CAP-84 routing contract.
    /// Customers can pay directly via SAC `transfer(from, W(contract_id, invoice_seq), amount)`
    /// or via `pay_invoice`. Accumulated SAC funds can only be swept or refunded by `owner`.
    pub fn init(
        env: Env,
        owner: Address,
        settlement: Address,
        asset: Address,
    ) -> Result<(), RouterError> {
        if env.storage().instance().has(&DataKey::Owner) {
            return Err(RouterError::AlreadyInitialized);
        }
        owner.require_auth();
        env.storage().instance().set(&DataKey::Owner, &owner);
        env.storage().instance().set(&DataKey::Settlement, &settlement);
        env.storage().instance().set(&DataKey::Asset, &asset);
        env.storage().instance().set(&DataKey::TotalSwept, &0_i128);
        bump_instance(&env);
        env.events()
            .publish((symbol_short!("init"),), (owner, settlement, asset));
        Ok(())
    }

    /// Registers an expected invoice sequence id on-chain so payers or auditors can
    /// verify the expected amount and ledger expiry independently.
    pub fn register_invoice(
        env: Env,
        invoice_id: u64,
        expected_amount: i128,
        expires_at_ledger: u32,
    ) -> Result<(), RouterError> {
        require_owner(&env)?;
        if invoice_id == 0 {
            return Err(RouterError::InvalidInvoiceId);
        }
        if expected_amount <= 0 {
            return Err(RouterError::InvalidAmount);
        }
        let key = DataKey::Invoice(invoice_id);
        if env.storage().persistent().has(&key) {
            return Err(RouterError::InvoiceAlreadyRegistered);
        }
        let state = InvoiceState {
            expected_amount,
            received_amount: 0,
            refunded_amount: 0,
            expires_at_ledger,
        };
        env.storage().persistent().set(&key, &state);
        env.storage().persistent().extend_ttl(
            &key,
            INSTANCE_LIFETIME_THRESHOLD,
            INSTANCE_BUMP_AMOUNT,
        );
        env.events().publish(
            (symbol_short!("inv_reg"), invoice_id),
            (expected_amount, expires_at_ledger),
        );
        Ok(())
    }

    /// Contract-mediated payment path (complements direct CAP-84 SAC transfer to W...).
    /// Pulls `amount` of the configured SAC asset from `from` into this contract and
    /// records cumulative received funds against `invoice_id`.
    pub fn pay_invoice(
        env: Env,
        from: Address,
        invoice_id: u64,
        amount: i128,
    ) -> Result<i128, RouterError> {
        if invoice_id == 0 {
            return Err(RouterError::InvalidInvoiceId);
        }
        if amount <= 0 {
            return Err(RouterError::InvalidAmount);
        }
        from.require_auth();
        bump_instance(&env);

        let asset: Address = env
            .storage()
            .instance()
            .get(&DataKey::Asset)
            .ok_or(RouterError::NotInitialized)?;
        let token_client = token::Client::new(&env, &asset);
        token_client.transfer(&from, &env.current_contract_address(), &amount);

        let key = DataKey::Invoice(invoice_id);
        let mut state: InvoiceState = env
            .storage()
            .persistent()
            .get(&key)
            .unwrap_or(InvoiceState {
                expected_amount: 0,
                received_amount: 0,
                refunded_amount: 0,
                expires_at_ledger: 0,
            });
        state.received_amount = state
            .received_amount
            .checked_add(amount)
            .ok_or(RouterError::InvalidAmount)?;
        env.storage().persistent().set(&key, &state);
        env.storage().persistent().extend_ttl(
            &key,
            INSTANCE_LIFETIME_THRESHOLD,
            INSTANCE_BUMP_AMOUNT,
        );

        env.events()
            .publish((symbol_short!("paid"), invoice_id), (from, amount, state.received_amount));
        Ok(state.received_amount)
    }

    /// Owner-only sweep of settled SAC balance (from both CAP-84 W... direct transfers
    /// and `pay_invoice` calls) to the configured settlement destination.
    pub fn sweep(env: Env, amount: i128) -> Result<i128, RouterError> {
        require_owner(&env)?;
        if amount <= 0 {
            return Err(RouterError::InvalidAmount);
        }
        let asset: Address = env
            .storage()
            .instance()
            .get(&DataKey::Asset)
            .ok_or(RouterError::NotInitialized)?;
        let settlement: Address = env
            .storage()
            .instance()
            .get(&DataKey::Settlement)
            .ok_or(RouterError::NotInitialized)?;
        let token_client = token::Client::new(&env, &asset);
        let bal = token_client.balance(&env.current_contract_address());
        if bal < amount {
            return Err(RouterError::InsufficientBalance);
        }
        token_client.transfer(&env.current_contract_address(), &settlement, &amount);

        let prev_swept: i128 = env
            .storage()
            .instance()
            .get(&DataKey::TotalSwept)
            .unwrap_or(0);
        let new_swept = prev_swept
            .checked_add(amount)
            .ok_or(RouterError::InvalidAmount)?;
        env.storage().instance().set(&DataKey::TotalSwept, &new_swept);
        env.events()
            .publish((symbol_short!("swept"),), (settlement, amount, new_swept));
        Ok(new_swept)
    }

    /// Owner-only on-chain refund from the routing contract back to a customer.
    /// If the invoice has recorded `pay_invoice` receipts, cumulative refunds cannot exceed
    /// `received_amount`. For direct CAP-84 W... SAC transfers (where `received_amount == 0`
    /// in contract storage), the transfer is bounded by the contract's live SAC balance.
    pub fn refund(
        env: Env,
        to: Address,
        invoice_id: u64,
        amount: i128,
    ) -> Result<i128, RouterError> {
        require_owner(&env)?;
        if invoice_id == 0 {
            return Err(RouterError::InvalidInvoiceId);
        }
        if amount <= 0 {
            return Err(RouterError::InvalidAmount);
        }
        let asset: Address = env
            .storage()
            .instance()
            .get(&DataKey::Asset)
            .ok_or(RouterError::NotInitialized)?;
        let token_client = token::Client::new(&env, &asset);
        let bal = token_client.balance(&env.current_contract_address());
        if bal < amount {
            return Err(RouterError::InsufficientBalance);
        }

        let key = DataKey::Invoice(invoice_id);
        let mut state: InvoiceState = env
            .storage()
            .persistent()
            .get(&key)
            .unwrap_or(InvoiceState {
                expected_amount: 0,
                received_amount: 0,
                refunded_amount: 0,
                expires_at_ledger: 0,
            });
        let next_refunded = state
            .refunded_amount
            .checked_add(amount)
            .ok_or(RouterError::InvalidAmount)?;
        if state.received_amount > 0 && next_refunded > state.received_amount {
            return Err(RouterError::RefundExceedsReceived);
        }
        state.refunded_amount = next_refunded;
        env.storage().persistent().set(&key, &state);
        env.storage().persistent().extend_ttl(
            &key,
            INSTANCE_LIFETIME_THRESHOLD,
            INSTANCE_BUMP_AMOUNT,
        );

        token_client.transfer(&env.current_contract_address(), &to, &amount);
        env.events()
            .publish((symbol_short!("refund"), invoice_id), (to, amount, next_refunded));
        Ok(next_refunded)
    }

    /// Owner-only update of the settlement destination address.
    pub fn update_settlement(env: Env, new_settlement: Address) -> Result<(), RouterError> {
        require_owner(&env)?;
        env.storage()
            .instance()
            .set(&DataKey::Settlement, &new_settlement);
        env.events()
            .publish((symbol_short!("settle"),), (new_settlement,));
        Ok(())
    }

    // --- Read-only views ---

    pub fn owner(env: Env) -> Result<Address, RouterError> {
        env.storage()
            .instance()
            .get(&DataKey::Owner)
            .ok_or(RouterError::NotInitialized)
    }

    pub fn settlement(env: Env) -> Result<Address, RouterError> {
        env.storage()
            .instance()
            .get(&DataKey::Settlement)
            .ok_or(RouterError::NotInitialized)
    }

    pub fn asset(env: Env) -> Result<Address, RouterError> {
        env.storage()
            .instance()
            .get(&DataKey::Asset)
            .ok_or(RouterError::NotInitialized)
    }

    pub fn balance(env: Env) -> Result<i128, RouterError> {
        let asset: Address = env
            .storage()
            .instance()
            .get(&DataKey::Asset)
            .ok_or(RouterError::NotInitialized)?;
        let token_client = token::Client::new(&env, &asset);
        Ok(token_client.balance(&env.current_contract_address()))
    }

    pub fn invoice(env: Env, invoice_id: u64) -> Option<InvoiceState> {
        env.storage().persistent().get(&DataKey::Invoice(invoice_id))
    }

    pub fn total_swept(env: Env) -> i128 {
        env.storage()
            .instance()
            .get(&DataKey::TotalSwept)
            .unwrap_or(0)
    }
}

#[cfg(test)]
mod test;
