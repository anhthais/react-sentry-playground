/**
 * ReplayJourneyPage — Sentry Session Replay + User Journey demo
 *
 * ┌─ Replay SDK APIs ────────────────────────────────────────────────────────┐
 * │  getReplay()              Get the Replay instance from the Sentry client  │
 * │  replay.getReplayId()     Get session ID to deep-link in Sentry UI       │
 * │  replay.start()           Programmatically start / resume recording      │
 * │  replay.stop()            Stop recording (pending buffer is discarded)   │
 * │  replay.flush()           Force-upload buffered segments immediately     │
 * │  Sentry.addBreadcrumb()   Custom timeline events in the replay viewer   │
 * │  Sentry.startSpan()       Wrap journey steps as performance spans       │
 * └──────────────────────────────────────────────────────────────────────────┘
 *
 * ┌─ HTML Privacy Attributes (no SDK config needed — work out of the box) ───┐
 * │  data-sentry-mask     Replace element text with *** in the recording     │
 * │  data-sentry-unmask   Show element text even when maskAllText: true      │
 * │  data-sentry-block    Replace element with a solid grey rectangle        │
 * │  data-sentry-ignore   Stop recording DOM mutations from this subtree     │
 * └──────────────────────────────────────────────────────────────────────────┘
 *
 * How to observe the results:
 *   1. Set PUBLIC_SENTRY_DSN in .env.development
 *   2. Walk through the checkout journey
 *   3. In Sentry → Replays, search for the session ID shown in the panel
 *   4. Watch breadcrumbs, spans, and privacy masking in the replay timeline
 */

import { useState, Fragment } from 'react';
import * as Sentry from '@sentry/react';
import { getReplay } from '@sentry/react';
import type { LucideIcon } from 'lucide-react';
import {
  Film,
  Video,
  VideoOff,
  Zap,
  RotateCcw,
  ChevronRight,
  ArrowLeft,
  Copy,
  Check,
  ShoppingBag,
  ShoppingCart,
  CreditCard,
  PackageCheck,
  AlertCircle,
  CheckCircle2,
  Shield,
  Info,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { Banner } from '@/components/banner';
import { useToast } from '@/hooks/use-toast';

const PRODUCTS = [
  {
    id: 'prod_001',
    name: 'Sentry Developer',
    price: 26,
    description: '100K events/mo · 1-day retention · 1 seat',
  },
  {
    id: 'prod_002',
    name: 'Sentry Team',
    price: 89,
    description: '500K events/mo · 7-day retention · 10 seats',
  },
  {
    id: 'prod_003',
    name: 'Sentry Business',
    price: 299,
    description: '5M events/mo · 30-day retention · Unlimited seats',
  },
] as const;

type Product = (typeof PRODUCTS)[number];
type Step = 0 | 1 | 2 | 3; // browse | cart | checkout | confirm
type Outcome = 'success' | 'error' | null;

interface StepMeta {
  label: string;
  Icon: LucideIcon;
}

const STEP_META: StepMeta[] = [
  { label: 'Browse', Icon: ShoppingBag },
  { label: 'Cart', Icon: ShoppingCart },
  { label: 'Checkout', Icon: CreditCard },
  { label: 'Confirm', Icon: PackageCheck },
];

const PRIVACY_REF = [
  {
    attr: 'data-sentry-mask',
    summary: 'Mask text content',
    detail:
      "The element's text is replaced with *** in the recording. The element's shape and layout are preserved — Sentry can still detect rage/dead clicks on it.",
  },
  {
    attr: 'data-sentry-block',
    summary: 'Block entire element',
    detail:
      'The element and all its children are replaced with a solid grey rectangle. Use for credit-card widgets, canvases, or any visually sensitive container.',
  },
  {
    attr: 'data-sentry-unmask',
    summary: 'Force-show text',
    detail:
      'When maskAllText: true is set in replayIntegration(), this attribute exempts the element — its text will remain visible in the recording. Useful for non-sensitive labels in an otherwise fully-masked app.',
  },
  {
    attr: 'data-sentry-ignore',
    summary: 'Ignore DOM mutations',
    detail:
      "DOM changes inside this subtree are not captured after the initial snapshot. The element's initial render IS recorded. Ideal for high-frequency animated/live-data regions (clocks, charts) to reduce replay payload size.",
  },
] as const;

function addJourneyBreadcrumb(
  message: string,
  data?: Record<string, unknown>,
) {
  Sentry.addBreadcrumb({
    category: 'user.journey',
    type: 'navigation',
    message,
    level: 'info',
    data,
    timestamp: Date.now() / 1000,
  });
}

export function ReplayJourneyPage() {
  const replay = getReplay();
  const { toast } = useToast();

  const [step, setStep] = useState<Step>(0);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [copiedId, setCopiedId] = useState(false);
  // Recording may already be active on mount (replaysSessionSampleRate: 1.0 in dev)
  const [isRecording, setIsRecording] = useState(() => !!replay?.getReplayId());
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    address: '',
    cardNumber: '',
    expiry: '',
    cvv: '',
  });

  // getReplayId() returns the active session UUID, or undefined when stopped
  const replayId = replay?.getReplayId();

  async function handleStartRecording() {
    if (!replay) {
      toast({
        title: 'Replay not initialised',
        description: 'Add PUBLIC_SENTRY_DSN to .env.development and restart the dev server.',
        variant: 'destructive',
      });
      return;
    }
    // start() begins a new recording session and generates a fresh replay ID
    await replay.start();
    setIsRecording(true);
    const id = replay.getReplayId();
    toast({
      title: '● Recording started',
      description: id ? `Session: ${id.slice(0, 8)}…` : 'Session initialising…',
    });
  }

  async function handleStopRecording() {
    if (!replay) return;
    // stop() halts recording; any buffered segments are discarded (not uploaded)
    await replay.stop();
    setIsRecording(false);
    toast({ title: '○ Recording stopped', description: 'Pending buffer discarded.' });
  }

  async function handleFlush() {
    if (!replay) return;
    // flush() uploads all buffered segments to Sentry immediately.
    // Normally Sentry sends them every ~30 s; call flush() on critical events (errors, checkout complete, logout) to ensure timely delivery.
    await replay.flush();
    toast({ title: '⚡ Flushed', description: 'Buffered replay segments uploaded to Sentry.' });
  }

  function handleCopyId() {
    if (!replayId) return;
    void navigator.clipboard.writeText(replayId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  }

  function handleSelectProduct(product: Product) {
    setSelectedProduct(product);

    addJourneyBreadcrumb('Product selected', {
      productId: product.id,
      productName: product.name,
      price: product.price,
    });

    Sentry.setTag('journey.step', 'cart');
    Sentry.setTag('journey.product', product.id);

    void Sentry.startSpan(
      {
        name: 'journey: browse → cart',
        op: 'ui.navigation',
        attributes: { 'product.id': product.id, 'product.name': product.name },
      },
      async () => {
        setStep(1);
      },
    );

    toast({ title: `${product.name} added to cart`, description: 'breadcrumb + span sent to Sentry' });
  }

  function handleProceedToCheckout() {
    addJourneyBreadcrumb('Proceeded to checkout', { productId: selectedProduct?.id });
    Sentry.setTag('journey.step', 'checkout');

    void Sentry.startSpan(
      { name: 'journey: cart → checkout', op: 'ui.navigation' },
      async () => {
        setStep(2);
      },
    );
  }

  async function handlePlaceOrder(withError: boolean) {
    if (!selectedProduct) return;
    setIsSubmitting(true);

    try {
      await Sentry.startSpan(
        {
          name: 'journey: checkout → confirm',
          op: 'ui.submit',
          attributes: {
            'order.product': selectedProduct.id,
            'order.total': selectedProduct.price,
            'order.simulate_error': withError,
          },
        },
        async () => {
          // Simulate async payment processing
          await new Promise<void>((resolve) => setTimeout(resolve, 900));

          if (withError) {
            Sentry.addBreadcrumb({
              category: 'user.journey',
              type: 'error',
              message: 'Payment declined',
              level: 'error',
              data: { code: 'card_declined', reason: 'insufficient_funds' },
              timestamp: Date.now() / 1000,
            });

            Sentry.setTag('journey.outcome', 'error');
            Sentry.setTag('journey.step', 'failed');

            // withScope: adds journey context to this one error event only
            Sentry.withScope((scope) => {
              scope.setContext('journey', {
                step: 'checkout',
                product: selectedProduct.name,
                total: selectedProduct.price,
              });
              Sentry.captureException(new Error('Payment declined: card_declined'));
            });

            // flush() immediately: guarantees the replay uploads before the user closes the tab or navigates away after seeing the error screen
            if (replay) await replay.flush();

            setOutcome('error');
          } else {
            addJourneyBreadcrumb('Order placed successfully', {
              orderId: `ord_${selectedProduct.id}_${Math.random().toString(36).slice(2, 8)}`,
              total: selectedProduct.price,
            });

            Sentry.setTag('journey.outcome', 'success');
            Sentry.setTag('journey.step', 'confirmed');
            Sentry.captureMessage('User journey: checkout completed', 'info');

            // flush() after success: upload the full journey recording promptly
            if (replay) await replay.flush();

            setOutcome('success');
          }

          setStep(3);
        },
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleRestart() {
    setStep(0);
    setSelectedProduct(null);
    setOutcome(null);
    setForm({ fullName: '', email: '', address: '', cardNumber: '', expiry: '', cvv: '' });
    Sentry.setTag('journey.step', 'browse');
    Sentry.setTag('journey.outcome', '');
    Sentry.setTag('journey.product', '');
    addJourneyBreadcrumb('Journey restarted');
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <Banner
        title="Session Replay & User Journey"
        description="Walk through a simulated 4-step checkout to see how Sentry Replay captures each breadcrumb, performance span, and privacy-masked element in a full user session."
        icon={Film}
        tone="violet"
      />

      <Card className={isRecording ? 'border-sentry/50' : undefined}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Video className="h-4 w-4" /> Replay Controls
            </CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant={isRecording ? 'success' : 'outline'}>
                {isRecording ? '● Recording' : '○ Stopped'}
              </Badge>
              {!replay && (
                <Badge variant="destructive">SDK not init — no DSN set</Badge>
              )}
            </div>
          </div>
          <CardDescription>
            In development, recording starts automatically because{' '}
            <code className="text-xs bg-muted px-1 rounded">replaysSessionSampleRate: 1.0</code>.
            Use the controls below to manually start, stop, or flush the session.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Session Replay ID
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 truncate text-xs bg-muted rounded px-2 py-1.5 font-mono min-w-0">
                {replayId ?? '— not recording —'}
              </code>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0"
                disabled={!replayId}
                onClick={handleCopyId}
                aria-label="Copy replay ID"
              >
                {copiedId
                  ? <Check className="h-3.5 w-3.5 text-green-500" />
                  : <Copy className="h-3.5 w-3.5" />}
              </Button>
            </div>
            {replayId && (
              <p className="text-xs text-muted-foreground">
                In Sentry → <strong>Replays</strong>, search by this ID to watch the full recording.
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline" size="sm" className="gap-1.5"
              disabled={isRecording || !replay}
              onClick={() => void handleStartRecording()}
            >
              <Video className="h-3.5 w-3.5" /> Start
            </Button>
            <Button
              variant="outline" size="sm" className="gap-1.5"
              disabled={!isRecording || !replay}
              onClick={() => void handleStopRecording()}
            >
              <VideoOff className="h-3.5 w-3.5" /> Stop
            </Button>
            <Button
              variant="outline" size="sm" className="gap-1.5"
              disabled={!isRecording || !replay}
              onClick={() => void handleFlush()}
            >
              <Zap className="h-3.5 w-3.5" /> Flush
            </Button>
          </div>

          <div className="rounded-md bg-muted/50 p-3 text-xs text-muted-foreground space-y-1">
            <p>
              <strong className="text-foreground">start()</strong> — Begin a new recording session.
              Generates a fresh replay ID.
            </p>
            <p>
              <strong className="text-foreground">stop()</strong> — Halt recording.
              Buffered segments are discarded, not sent.
            </p>
            <p>
              <strong className="text-foreground">flush()</strong> — Upload buffered segments now.
              Default upload cadence is ~30 s; call on errors or journey ends.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Simulated Checkout Journey</CardTitle>
          <CardDescription>
            Each step calls{' '}
            <code className="text-xs bg-muted px-1 rounded">Sentry.addBreadcrumb()</code> and{' '}
            <code className="text-xs bg-muted px-1 rounded">Sentry.startSpan()</code> — both
            visible in the Replay timeline and Trace view.
          </CardDescription>

          <div className="pt-2 space-y-3">
            <div className="flex items-center">
              {STEP_META.map((s, idx) => {
                const done = idx < step;
                const current = idx === step;
                return (
                  <Fragment key={s.label}>
                    <div className="flex flex-col items-center gap-1">
                      <div
                        className={cn(
                          'w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all',
                          current
                            ? 'border-primary bg-primary/10 text-primary'
                            : done
                              ? 'border-green-500 bg-green-500/10 text-green-600'
                              : 'border-border text-muted-foreground/40',
                        )}
                      >
                        {done
                          ? <Check className="h-3.5 w-3.5" />
                          : <s.Icon className="h-3.5 w-3.5" />}
                      </div>
                      <span
                        className={cn(
                          'text-[10px] font-medium hidden sm:block',
                          current ? 'text-primary' : done ? 'text-green-600' : 'text-muted-foreground/50',
                        )}
                      >
                        {s.label}
                      </span>
                    </div>
                    {idx < STEP_META.length - 1 && (
                      <div
                        className={cn(
                          'flex-1 h-0.5 mx-1 mb-3.5 transition-colors',
                          done ? 'bg-green-500' : 'bg-border',
                        )}
                      />
                    )}
                  </Fragment>
                );
              })}
            </div>
            <Progress value={((step + 1) / STEP_META.length) * 100} className="h-1" />
          </div>
        </CardHeader>

        <CardContent>

          {/* ── Step 0: Browse ──────────────────────────────────────────── */}
          {step === 0 && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Select a plan to begin. Sentry records the click as a replay breadcrumb
                and wraps the navigation in a performance span.
              </p>
              <div className="space-y-2">
                {PRODUCTS.map((p) => (
                  <button
                    key={p.id}
                    className="w-full text-left border rounded-lg p-4 hover:border-primary hover:bg-primary/5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    onClick={() => handleSelectProduct(p)}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-semibold">{p.name}</p>
                        <p className="text-sm text-muted-foreground truncate">{p.description}</p>
                      </div>
                      <div className="shrink-0 flex items-center gap-1.5">
                        <span className="font-bold">
                          ${p.price}
                          <span className="text-sm font-normal text-muted-foreground">/mo</span>
                        </span>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ── Step 1: Cart ────────────────────────────────────────────── */}
          {step === 1 && selectedProduct && (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/35 bg-amber-50/70 p-3.5 text-sm leading-relaxed dark:border-amber-500/25 dark:bg-amber-500/10">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <p className="text-foreground">
                  The total price below has{' '}
                  <code className="rounded border border-amber-500/50 px-1.5 py-0.5 text-[11px] font-mono">data-sentry-mask</code>.
                  In the Sentry Replay viewer, that number appears as <strong>***</strong> while
                  the element&apos;s layout stays intact.
                </p>
              </div>

              <div className="space-y-3 rounded-xl border border-border/60 bg-card/70 p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{selectedProduct.name}</p>
                    <p className="text-sm text-muted-foreground">{selectedProduct.description}</p>
                  </div>
                  <Badge variant="outline">1 × /mo</Badge>
                </div>
                <Separator />
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-muted-foreground">
                    Total <em>(masked in replay)</em>
                  </p>
                  {/*
                    data-sentry-mask: the price text is replaced with *** in the recording.
                    Add this to any element whose text content is sensitive but whose
                    visual shape/position is acceptable to capture.
                  */}
                  <p className="text-lg font-bold tabular-nums" data-sentry-mask="">
                    ${selectedProduct.price}.00
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                <Button variant="outline" size="sm" className="gap-1" onClick={() => setStep(0)}>
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </Button>
                <Button size="sm" className="gap-1 sm:min-w-44" onClick={handleProceedToCheckout}>
                  Proceed to Checkout <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}

          {/* ── Step 2: Checkout ────────────────────────────────────────── */}
          {step === 2 && selectedProduct && (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-lg border border-cyan-500/35 bg-cyan-50/70 p-3.5 text-sm leading-relaxed dark:border-cyan-500/25 dark:bg-cyan-500/10">
                <Shield className="mt-0.5 h-4 w-4 shrink-0 text-cyan-700 dark:text-cyan-300" />
                <p className="text-foreground">
                  Each field uses a different replay privacy attribute. The badges show
                  exactly what Sentry Replay captures for that element.
                </p>
              </div>

              <div className="space-y-4 rounded-xl border border-border/60 bg-card/70 p-4 shadow-sm">

                {/* Full Name — no attribute → visible in replay */}
                <div className="space-y-1.5">
                  <Label htmlFor="fullName" className="flex items-center gap-1.5 text-sm font-medium">
                    Full Name
                    <Badge variant="outline" className="text-[10px] py-0 font-normal">
                      visible in replay
                    </Badge>
                  </Label>
                  <Input
                    id="fullName" placeholder="Jane Doe" autoComplete="name"
                    value={form.fullName}
                    onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                  />
                </div>

                {/* Email — data-sentry-mask → text becomes *** */}
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="flex items-center gap-1.5 text-sm font-medium">
                    Email
                    <Badge variant="warning" className="text-[10px] py-0 font-normal">
                      data-sentry-mask → ***
                    </Badge>
                  </Label>
                  {/*
                    data-sentry-mask on the <input>: the typed email address is
                    replaced with *** in the replay. The input box itself is still visible.
                    Note: maskAllInputs: true in instrument.ts also masks the INPUT VALUE
                    independently — data-sentry-mask additionally masks the element's text node.
                  */}
                  <Input
                    id="email" type="email" placeholder="jane@example.com" autoComplete="email"
                    data-sentry-mask=""
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  />
                </div>

                {/* Shipping Address — visible */}
                <div className="space-y-1.5">
                  <Label htmlFor="address" className="flex items-center gap-1.5 text-sm font-medium">
                    Shipping Address
                    <Badge variant="outline" className="text-[10px] py-0 font-normal">
                      visible in replay
                    </Badge>
                  </Label>
                  <Input
                    id="address" placeholder="123 Main St, City, State" autoComplete="street-address"
                    value={form.address}
                    onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                  />
                </div>

                <div className="rounded-md border border-border/60 bg-muted/30 px-3 py-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Payment Details
                  </p>
                </div>

                {/*
                  data-sentry-block on the wrapper div: the ENTIRE card number section
                  (label + input) is replaced with a solid grey rectangle in the replay.
                  Use this for any PCI-sensitive widget, embedded iframe, or canvas.
                */}
                <div className="space-y-1.5" data-sentry-block="">
                  <Label htmlFor="cardNumber" className="flex items-center gap-1.5 text-sm font-medium">
                    Card Number
                    <Badge variant="destructive" className="text-[10px] py-0 font-normal">
                      data-sentry-block → ▓▓▓
                    </Badge>
                  </Label>
                  <Input
                    id="cardNumber" placeholder="4242 4242 4242 4242" maxLength={19} autoComplete="cc-number"
                    value={form.cardNumber}
                    onChange={(e) => setForm((f) => ({ ...f, cardNumber: e.target.value }))}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5" data-sentry-block="">
                    <Label htmlFor="expiry" className="flex items-center gap-1.5 text-sm font-medium">
                      Expiry
                      <Badge variant="destructive" className="text-[10px] py-0 font-normal">
                        data-sentry-block
                      </Badge>
                    </Label>
                    <Input
                      id="expiry" placeholder="MM/YY" maxLength={5} autoComplete="cc-exp"
                      value={form.expiry}
                      onChange={(e) => setForm((f) => ({ ...f, expiry: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5" data-sentry-block="">
                    <Label htmlFor="cvv" className="flex items-center gap-1.5 text-sm font-medium">
                      CVV
                      <Badge variant="destructive" className="text-[10px] py-0 font-normal">
                        data-sentry-block
                      </Badge>
                    </Label>
                    <Input
                      id="cvv" placeholder="123" maxLength={4} autoComplete="cc-csc"
                      value={form.cvv}
                      onChange={(e) => setForm((f) => ({ ...f, cvv: e.target.value }))}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/30 px-3 py-2.5 text-sm">
                <span className="text-muted-foreground">Order total</span>
                <span className="font-bold tabular-nums">${selectedProduct.price}.00 / mo</span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  variant="outline" size="sm" className="gap-1"
                  disabled={isSubmitting}
                  onClick={() => setStep(1)}
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </Button>
                {/* Success path: captureMessage + replay.flush() */}
                <Button
                  size="sm" className="flex-1 gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700"
                  disabled={isSubmitting}
                  onClick={() => void handlePlaceOrder(false)}
                >
                  {isSubmitting
                    ? 'Processing…'
                    : <><CheckCircle2 className="h-3.5 w-3.5" /> Place Order — Success</>}
                </Button>
                {/* Error path: captureException + replay.flush() */}
                <Button
                  variant="destructive" size="sm" className="gap-1.5 flex-1"
                  disabled={isSubmitting}
                  onClick={() => void handlePlaceOrder(true)}
                >
                  {isSubmitting
                    ? 'Processing…'
                    : <><AlertCircle className="h-3.5 w-3.5" /> Place Order — Error</>}
                </Button>
              </div>
            </div>
          )}

          {/* ── Step 3: Confirm ─────────────────────────────────────────── */}
          {step === 3 && (
            <div className="space-y-4 py-2">
              <div className="rounded-xl border border-border/70 bg-card p-5 shadow-sm">
                <div className="flex flex-col items-center gap-3 text-center">
                  {outcome === 'success'
                    ? (
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15">
                        <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                      </div>
                    )
                    : (
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-destructive/15">
                        <AlertCircle className="h-8 w-8 text-destructive" />
                      </div>
                    )}
                  <div>
                    <p className="text-lg font-semibold">
                      {outcome === 'success' ? '🎉 Order Placed!' : '❌ Payment Declined'}
                    </p>
                    <p className="mt-1 max-w-md text-sm leading-relaxed text-foreground/80 dark:text-muted-foreground">
                      {outcome === 'success'
                        ? <>
                          <code className="rounded border border-border/60 bg-muted px-1 py-0.5 text-xs text-foreground">captureMessage</code> + <code className="rounded border border-border/60 bg-muted px-1 py-0.5 text-xs text-foreground">replay.flush()</code> were called.
                          The complete journey replay is uploading to Sentry now.
                        </>
                        : <>
                          <code className="rounded border border-border/60 bg-muted px-1 py-0.5 text-xs text-foreground">captureException</code> + <code className="rounded border border-border/60 bg-muted px-1 py-0.5 text-xs text-foreground">replay.flush()</code> were called.
                          Open the error in Sentry and click the <strong>Replay</strong> tab to watch
                          this exact session.
                        </>
                      }
                    </p>
                  </div>
                </div>
              </div>

              {replayId && (
                <div
                  className={cn(
                    'space-y-1.5 rounded-lg border p-3 text-sm',
                    outcome === 'success'
                      ? 'border-emerald-500/35 bg-emerald-50/70 dark:border-emerald-500/25 dark:bg-emerald-500/10'
                      : 'border-destructive/35 bg-red-50/70 dark:border-destructive/25 dark:bg-destructive/10',
                  )}
                >
                  <p className="font-semibold">
                    {outcome === 'success' ? '✓ Replay uploaded' : '⚠ Error + replay uploaded'}
                  </p>
                  <p className="leading-relaxed text-foreground/80 dark:text-muted-foreground">
                    Session ID: <code className="rounded bg-background/70 px-1 py-0.5 font-mono text-xs">{replayId}</code>
                  </p>
                  <p className="leading-relaxed text-foreground/80 dark:text-muted-foreground">
                    {outcome === 'success'
                      ? 'Sentry → Replays → search this session ID.'
                      : 'Sentry → Issues → [Payment Declined error] → Replay tab.'}
                  </p>
                </div>
              )}

              <div className="flex justify-center">
                <Button variant="outline" size="sm" className="gap-1.5" onClick={handleRestart}>
                  <RotateCcw className="h-3.5 w-3.5" /> Run Journey Again
                </Button>
              </div>
            </div>
          )}

        </CardContent>
      </Card>

      {/* ── Privacy Controls Reference ───────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Shield className="h-4 w-4 text-sentry" /> Replay Privacy Controls
          </CardTitle>
          <CardDescription>
            Add these HTML attributes to any element — no extra SDK configuration required.
            They are recognised automatically by{' '}
            <code className="text-xs bg-muted px-1 rounded">replayIntegration()</code>.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {PRIVACY_REF.map((item, idx) => (
            <div key={item.attr}>
              <div className="flex items-start gap-3">
                <code className="shrink-0 mt-0.5 text-xs bg-muted px-1.5 py-0.5 rounded font-mono whitespace-nowrap">
                  {item.attr}
                </code>
                <div className="flex-1 min-w-0 space-y-2">
                  <p className="text-sm font-medium">{item.summary}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{item.detail}</p>

                  <div className="flex items-center gap-2 bg-muted/40 border rounded p-2 text-xs flex-wrap">
                    <span className="text-muted-foreground shrink-0">In replay viewer:</span>
                    {item.attr === 'data-sentry-mask' && (
                      <span
                        className="font-mono text-amber-600 dark:text-amber-400"
                        data-sentry-mask=""
                      >
                        sensitive.email@example.com
                      </span>
                    )}
                    {item.attr === 'data-sentry-block' && (
                      <span
                        data-sentry-block=""
                        className="inline-flex items-center justify-center bg-gray-400 text-white rounded px-2 py-0.5 font-mono text-[10px]"
                      >
                        Blocked element
                      </span>
                    )}
                    {item.attr === 'data-sentry-unmask' && (
                      <span
                        className="font-mono text-green-600 dark:text-green-400"
                        data-sentry-unmask=""
                      >
                        always-visible-text
                      </span>
                    )}
                    {item.attr === 'data-sentry-ignore' && (
                      <span className="font-mono text-muted-foreground" data-sentry-ignore="">
                        initial snapshot only · mutations not recorded
                      </span>
                    )}
                  </div>
                </div>
              </div>
              {idx < PRIVACY_REF.length - 1 && <Separator className="mt-4" />}
            </div>
          ))}
        </CardContent>
      </Card>

      {/* ── Breadcrumb API reference ─────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Breadcrumb API</CardTitle>
          <CardDescription>
            <code>Sentry.addBreadcrumb()</code> annotates the Replay timeline with custom
            events. The <code>category</code>, <code>type</code>, and <code>data</code> fields
            are all searchable in the Sentry Replay viewer&apos;s event stream.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <pre className="rounded-md bg-muted/60 p-3 text-xs overflow-x-auto font-mono leading-relaxed text-foreground">
            {`Sentry.addBreadcrumb({
  category: 'user.journey',   // groups events in the timeline
  type: 'navigation',         // icon: 'navigation'|'http'|'user'|'error'
  message: 'Product selected: Sentry Team',
  level: 'info',              // 'debug'|'info'|'warning'|'error'|'fatal'
  data: {
    productId: 'prod_002',
    price: 89,
  },
  // ⚠️  timestamp is Unix SECONDS, not milliseconds
  timestamp: Date.now() / 1000,
});`}
          </pre>
        </CardContent>
      </Card>

    </div>
  );
}
