import logo from '../../../../assets/Dela_Logo.png';
import { OnboardingWindowBar } from './onboarding-window-bar';
import { Button } from '../../../ui/button';
export function IntroSequence({ onStart }: { onStart: () => void }) {
  return (
    <main className="grid h-full place-items-center bg-page text-ink">
      <OnboardingWindowBar />
      <section className="grid justify-items-center gap-6">
        <img src={logo} className="size-24" alt="SUE" />
        <h1 className="font-serif text-6xl tracking-widest">SUE</h1>
        <p className="text-ink-2">课程、项目与对话</p>
        <Button onClick={onStart}>开始设置</Button>
      </section>
    </main>
  );
}
