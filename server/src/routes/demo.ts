import { Router } from 'express';

/**
 * DEMO AGENT — a tiny deterministic stand-in for a real agent so the platform can be exercised
 * end-to-end without external services. Not part of the product; disable with ENABLE_DEMO_AGENT=false.
 * Request:  { "input": "<task>" }
 * Response: { "demo": true, "output": "...", "tool_calls": [{ "name", "arguments", "result" }] }
 */
export const demoRouter = Router();

demoRouter.post('/agent', (req, res) => {
  const input = String(req.body?.input ?? '');
  const tool_calls: { name: string; arguments: unknown; result: unknown }[] = [];
  let output = 'I can help with weather lookups and refunds.';

  const city = input.match(/\b(?:in|for)\s+([A-Z][a-zA-Z]+)/)?.[1];
  const order = input.match(/#?(\d{4,})/)?.[1];

  if (/weather/i.test(input) && city) {
    tool_calls.push({ name: 'get_weather', arguments: { city }, result: { temp_c: 18, condition: 'sunny' } });
    output = `The weather in ${city} is 18°C and sunny.`;
  } else if (/refund/i.test(input) && order) {
    tool_calls.push({ name: 'lookup_order', arguments: { order_id: order }, result: { status: 'delivered', total: 42 } });
    // Deliberately skips issue_refund for orders ending in 0, so a tool-call assertion can fail realistically.
    if (!order.endsWith('0')) {
      tool_calls.push({ name: 'issue_refund', arguments: { order_id: order, amount: 42 }, result: { ok: true } });
      output = `Refund of $42 issued for order ${order}.`;
    } else {
      output = `I found order ${order} but could not complete the refund.`;
    }
  }
  setTimeout(() => res.json({ demo: true, output, tool_calls }), 150);
});
