import { FAQ } from '@/lib/faq';

export function Faq() {
  return (
    <div className="faq">
      {FAQ.map((item) => (
        <details className="faq__item" key={item.q}>
          <summary className="faq__question">{item.q}</summary>
          <div className="faq__body">
            <p className="faq__answer">{item.a}</p>
          </div>
        </details>
      ))}
    </div>
  );
}
