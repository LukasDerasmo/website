---
title: "Solv Protocol exploit: where the money went"
date: 2026-12-06
summary: A format sample. Bottom line, key judgments with confidence levels, then analysis and sources.
tags: [blockchain forensics, financial crime]
draft: true
# pdf: /writing/solv-report.pdf
---

This is the sample post that shows the format. It stays a draft, so it never appears on the live site. Copy this file to start a new post.

## Bottom Line Up Front

On 5 March 2026 an attacker used a double-mint bug in Solv Protocol's BitcoinReserveOffering contract to take about $2.7M. The proceeds, roughly 1,211 ETH, moved across 8 wallets and into Tornado Cash within hours.

## Key Judgments

- **High confidence:** the 1,204.5 ETH deposited into Tornado Cash is the exploit's proceeds. The amounts reconcile to within 1 ETH.
- **High confidence:** the attacker tested the exploit beforehand, with a rehearsal on 28 February and a 1 BRO dry run on 1 March.
- **Moderate confidence:** the hub wallet that funded both laundering wallets is the best lead for off-chain attribution, through its RPC account and bridge activity.

## Analysis

The exploit wallet split the ETH between two laundering wallets within 35 minutes. They tried RAILGUN first, and its screening flagged the deposit. A 0.2 ETH test into Tornado Cash came next, then 57 deposits from four wallets.

A failed deployment went out 32 minutes before the live exploit. Anyone watching for it had a 32-minute window to act.

## Sources

1. On-chain transaction data, traced with MetaSleuth.
2. Solv Protocol's BitcoinReserveOffering contract source.
