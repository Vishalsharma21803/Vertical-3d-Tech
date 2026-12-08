import { useEffect, useId, useRef, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  FileDown,
  ShoppingCart,
} from 'lucide-react';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import type { ShopifyCartItemRecord } from '@/types/shopify';
import { formatCurrencyUsd } from '@/utils/uvGeometry';

export interface SaveExportModalProps {
  readonly open: boolean;
  readonly record: ShopifyCartItemRecord | null;
  readonly onClose: () => void;
  readonly onDownloadPdf: () => void;
}

type PayloadTab = 'ajax' | 'draft_order' | 'embed';

export function SaveExportModal({
  open,
  record,
  onClose,
  onDownloadPdf,
}: SaveExportModalProps) {
  const [activeTab, setActiveTab] = useState<PayloadTab>('ajax');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [addedToCart, setAddedToCart] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tabBaseId = useId();

  // Reset transient modal action state whenever a new saved record arrives or modal closes
  useEffect(() => {
    setAddedToCart(false);
    setCopied(false);
    setCopyError(null);
  }, [record?.cartItemId, open]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  if (!record) return null;

  const origin =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://your-demo.vercel.app';

  const embedSnippet = `<iframe
  src="${origin}/?embed=true&size=${record.configuration.size}&frame=${record.configuration.frame}&parent_origin=${encodeURIComponent(origin)}"
  style="width: 100%; height: 760px; border: 0; border-radius: 12px;"
  title="Custom Canopy Tent Configurator"
></iframe>`;

  const activeSnippet =
    activeTab === 'ajax'
      ? JSON.stringify(record.ajaxPayload, null, 2)
      : activeTab === 'draft_order'
        ? JSON.stringify(record.draftOrderLineItem, null, 2)
        : embedSnippet;

  const handleCopy = async (): Promise<void> => {
    setCopyError(null);
    try {
      await navigator.clipboard.writeText(activeSnippet);
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopyError('Clipboard access is blocked in this browser context. Select the text below to copy manually.');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Configuration Saved — ${record.designId}`}
      subtitle={`${record.variantSummary} · Quote ${record.quote.quoteId}`}
      maxWidthClass="max-w-4xl"
    >
      <div className="space-y-5">
        {addedToCart ? (
          <AlertBanner
            tone="success"
            message={`Added ${record.quantity} × ${record.title} (${formatCurrencyUsd(record.totalPrice)}) to mock Shopify cart with Design ID ${record.designId} and attached production properties.`}
          />
        ) : null}

        {copyError ? (
          <AlertBanner
            tone="warning"
            message={copyError}
            onDismiss={() => setCopyError(null)}
          />
        ) : null}

        {/* 4-Angle 3D Previews */}
        <div>
          <h3 className="text-xs font-semibold text-[var(--color-ink-secondary)] mb-2">
            Captured 3D visual proofs (attached to Shopify line item &amp; PDF)
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {(
              [
                ['front', 'Front'],
                ['back', 'Back'],
                ['left', 'Left'],
                ['right', 'Right'],
              ] as const
            ).map(([key, label]) => (
              <figure
                key={key}
                className="rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] overflow-hidden"
              >
                <div className="p-2.5 aspect-square flex items-center justify-center">
                  <img
                    src={record.previews[key]}
                    alt={`${label} 3D tent preview`}
                    className="w-full h-full object-contain"
                  />
                </div>
                <figcaption className="py-1.5 text-center text-[11px] font-medium text-[var(--color-ink-secondary)] bg-[var(--color-bg-surface)] border-t border-[var(--color-border-subtle)]">
                  {label}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>

        {/* Summary & Primary Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-[var(--radius-lg)] bg-[var(--color-bg-subtle)] border border-[var(--color-border-subtle)]">
          <div>
            <p className="text-sm font-semibold text-[var(--color-ink-primary)]">
              {record.title}
            </p>
            <p className="text-xs text-[var(--color-ink-secondary)] mt-0.5">
              Qty {record.quantity} × {formatCurrencyUsd(record.unitPrice)} ={' '}
              <strong className="text-[var(--color-ink-primary)]">
                {formatCurrencyUsd(record.totalPrice)}
              </strong>{' '}
              · Est. delivery {record.quote.estimatedDeliveryWindow}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="md" onClick={onDownloadPdf}>
              <FileDown className="w-4 h-4" aria-hidden="true" />
              <span>Download Production PDF</span>
            </Button>
            <Button
              variant="gold"
              size="md"
              onClick={() => setAddedToCart(true)}
            >
              <ShoppingCart className="w-4 h-4" aria-hidden="true" />
              <span>{addedToCart ? 'Added to Shopify Cart' : 'Add to Shopify Cart'}</span>
            </Button>
          </div>
        </div>

        {/* Shopify Integration & Iframe Payload Inspector */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="tablist"
              aria-label="Integration payload views"
              className="inline-flex items-center gap-1 p-1 rounded-[var(--radius-md)] bg-[var(--color-bg-muted)]"
            >
              {(
                [
                  ['ajax', 'Shopify /cart/add.js'],
                  ['draft_order', 'Draft Order Line Item'],
                  ['embed', 'Iframe Embed Code'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  id={`${tabBaseId}-tab-${id}`}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === id}
                  aria-controls={`${tabBaseId}-panel`}
                  onClick={() => setActiveTab(id)}
                  className={[
                    'px-2.5 py-1 text-xs font-medium rounded-[var(--radius-sm)] cursor-pointer transition-[background-color,color] duration-150',
                    activeTab === id
                      ? 'bg-[var(--color-bg-surface)] text-[var(--color-ink-primary)] shadow-2xs'
                      : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink-primary)]',
                  ].join(' ')}
                >
                  {label}
                </button>
              ))}
            </div>

            <Button variant="ghost" size="sm" onClick={handleCopy}>
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[var(--color-success)]" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </Button>
          </div>

          <div
            id={`${tabBaseId}-panel`}
            role="tabpanel"
            aria-labelledby={`${tabBaseId}-tab-${activeTab}`}
            className="rounded-[var(--radius-lg)] bg-[var(--color-code-bg)] text-[var(--color-code-ink)] p-3.5 overflow-x-auto max-h-64"
          >
            <div className="flex items-center gap-1.5 text-[11px] opacity-70 mb-2">
              <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {activeTab === 'ajax'
                  ? 'POST /cart/add.js — structured line-item properties ready for Shopify storefront'
                  : activeTab === 'draft_order'
                    ? 'Shopify Admin GraphQL draftOrderCreate — supports custom dynamic pricing'
                    : 'Embeddable iframe tag with postMessage integration'}
              </span>
            </div>
            <pre className="text-[11px] leading-relaxed font-mono m-0 whitespace-pre">
              {activeSnippet}
            </pre>
          </div>
        </div>
      </div>
    </Modal>
  );
}
