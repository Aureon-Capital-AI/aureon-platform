import { AppShell } from "@/components/layout/app-shell";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { LiveWorkspace } from "@/components/ai-solutions/live-workspace";
import { NewRequestForm } from "@/components/ai-solutions/new-request-form";
import { AiChatAssistant } from "@/components/ai-solutions/ai-chat-assistant";
import { TradingJournal } from "@/components/ai-solutions/trading-journal";
import { Backtesting } from "@/components/ai-solutions/backtesting";
import { NewsSignalsView } from "@/components/ai-solutions/news-signals";
import { ComingSoon } from "@/components/shared/coming-soon";
import { COMING_SOON } from "@/lib/launch";

const TABS = ["services", "news", "journal", "backtesting"];

export default async function AiSolutionsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const initialTab = tab && TABS.includes(tab) ? tab : "services";

  return (
    <AppShell
      title="AI Solutions"
      subtitle="Your AI workspace, market intelligence, and trading tools."
    >
      <div className="mx-auto flex max-w-[1500px] flex-col gap-5">
        <Tabs defaultValue={initialTab}>
          <TabsList variant="line" className="w-full overflow-x-auto">
            <TabsTrigger value="services">AI Services</TabsTrigger>
            <TabsTrigger value="news">News Trading</TabsTrigger>
            <TabsTrigger value="journal">Trading Journal</TabsTrigger>
            <TabsTrigger value="backtesting">Backtesting</TabsTrigger>
          </TabsList>

          <TabsContent value="services" className="mt-4">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              <div className="flex flex-col gap-5 lg:col-span-2">
                <LiveWorkspace />
              </div>

              <div className="flex flex-col gap-5">
                <NewRequestForm />
                {COMING_SOON.aiAssistant ? null : <AiChatAssistant />}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="news" className="mt-4">
            {COMING_SOON.newsTrading ? (
              <ComingSoon
                icon="mdi:newspaper-variant-outline"
                title="News Trading"
                description="Real-time market-moving news, instant alerts and rule-based automated trading are being connected to live feeds and MT5. Coming to early-access members soon."
              />
            ) : (
              <NewsSignalsView />
            )}
          </TabsContent>

          <TabsContent value="journal" className="mt-4">
            {COMING_SOON.journal ? (
              <ComingSoon
                icon="mdi:notebook-outline"
                title="Trading Journal"
                description="Import your MetaTrader 5 history and get performance stats and an AI coach report. Coming soon."
              />
            ) : (
              <TradingJournal />
            )}
          </TabsContent>

          <TabsContent value="backtesting" className="mt-4">
            {COMING_SOON.backtesting ? (
              <ComingSoon
                icon="mdi:chart-bell-curve-cumulative"
                title="Backtesting"
                description="Test strategies against your own trade history with the AI Trading Coach. Coming soon."
              />
            ) : (
              <Backtesting />
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
