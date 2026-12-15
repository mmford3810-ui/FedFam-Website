# Integration requirements

Current requirements are recorded in:

- [Service contracts](service-contracts.md)
- [Production readiness](production-readiness.md)
- [Hosting and email plan](hosting-and-email-plan.md)

The frontend has no simulated signup, donation, order or login success.
Newsletter can use an existing Wix hosted subscribe form or a real same-origin
API. Shop and membership use verified provider destinations. Stripe is deferred.
Provider backends, account migration, credentials, inventory and fulfilment are
not created merely by configuring frontend URLs.

Public values are documented in .env.production.example. Credentials belong in
a backend/provider secret store. Production configuration checks and public
content scanning run before release, followed by real end-to-end service tests.
