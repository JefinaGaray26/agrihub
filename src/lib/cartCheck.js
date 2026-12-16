
// Re-checks the cart against the marketplace ("Option A").
//
// Customers cannot read arbitrary products, and the marketplace function cannot
// look products up by id. So the cart is checked category by category, page by page.
// The database checkout function still makes the final decision at checkout.

export const SCAN_PAGE_SIZE = 49;
export const SCAN_MAX_PAGES = 10; // safety limit per category (500 products)

// Which product ids to look for in each category.
// Lines without a category are looked for in all categories ('').
export function planCategoryScans(lines) {
  const plan = new Map();

  for (const line of lines) {
    const key = line.categoryId || '';

    if (!plan.has(key)) {
      plan.set(key, new Set());
    }

    plan.get(key).add(line.productId);
  }

  return plan;
}

// fetchPage({ categoryId, limit, offset }) returns one page of normalized products.
// Returns { found: { [productId]: product }, incompleteCategories: [categoryId, ...] }.
export async function scanCart(
  lines,
  fetchPage,
  { pageSize = SCAN_PAGE_SIZE, maxPages = SCAN_MAX_PAGES } = {},
) {
  const found = {};
  const incompleteCategories = [];

  for (const [categoryId, wanted] of planCategoryScans(lines)) {
    const remaining = new Set(wanted);
    let offset = 0;
    let pages = 0;
    let reachedEnd = false;

    while (remaining.size > 0 && pages < maxPages) {
      const rows = await fetchPage({ categoryId, limit: pageSize, offset });
      pages += 1;

      for (const row of rows) {
        if (wanted.has(row.productId)) {
          found[row.productId] = row;
          remaining.delete(row.productId);
        }
      }

      if (rows.length < pageSize) {
        reachedEnd = true;
        break;
      }

      offset += pageSize;
    }

    if (remaining.size > 0 && !reachedEnd) {
      incompleteCategories.push(categoryId);
    }
  }

  return { found, incompleteCategories };
}

function sameMoney(a, b) {
  return Math.round(Number(a) * 100) === Math.round(Number(b) * 100);
}

// Status priority: unavailable | low_stock | price_changed | unchecked | ok
export function evaluateCart(lines, scan) {
  return lines.map((line) => {
    const current = scan.found[line.productId];

    if (!current) {
      const couldNotCheck = scan.incompleteCategories.includes(
        line.categoryId || '',
      );

      return {
        productId: line.productId,
        status: couldNotCheck ? 'unchecked' : 'unavailable',
        issues: [],
        available: null,
        currentPrice: null,
      };
    }

    const available = Number(current.quantity);
    const currentPrice = Number(current.price);
    const issues = [];

    if (Number.isFinite(available) && available < line.quantity) {
      issues.push('low_stock');
    }

    if (
      Number.isFinite(currentPrice) &&
      !sameMoney(currentPrice, line.price)
    ) {
      issues.push('price_changed');
    }

    return {
      productId: line.productId,
      status: issues.includes('low_stock')
        ? 'low_stock'
        : issues.includes('price_changed')
          ? 'price_changed'
          : 'ok',
      issues,
      available: Number.isFinite(available) ? available : null,
      currentPrice: Number.isFinite(currentPrice) ? currentPrice : null,
    };
  });
}

export function summarizeEvaluation(evaluations) {
  const summary = {
    unavailable: 0,
    lowStock: 0,
    priceChanged: 0,
    unchecked: 0,
  };

  for (const item of evaluations) {
    if (item.status === 'unavailable') {
      summary.unavailable += 1;
    }

    if (item.issues.includes('low_stock')) {
      summary.lowStock += 1;
    }

    if (item.issues.includes('price_changed')) {
      summary.priceChanged += 1;
    }

    if (item.status === 'unchecked') {
      summary.unchecked += 1;
    }
  }

  return {
    ...summary,
    blocking: summary.unavailable + summary.lowStock,
  };
}

// Ready for checkout: cart is non-empty and no item is unavailable or short on stock.
export function isCartReady(evaluations) {
  return (
    evaluations.length > 0 &&
    summarizeEvaluation(evaluations).blocking === 0
  );
}
