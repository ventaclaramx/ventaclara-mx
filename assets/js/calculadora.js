(function () {
  const $ = (selector) => document.querySelector(selector);

  const form = $("#price-form");
  const calculateBtn = $("#calculate-btn");
  const resetBtn = $("#reset-btn");
  const navToggle = $(".nav-toggle");
  const navMenu = $("#nav-menu");

  const fields = {
    cost: $("#cost"),
    packaging: $("#packaging"),
    shipping: $("#shipping"),
    otherCosts: $("#otherCosts"),
    profitPercent: $("#profitPercent"),
    platformFee: $("#platformFee"),
    paymentFee: $("#paymentFee"),
    fixedFee: $("#fixedFee"),
    discount: $("#discount"),
    vat: $("#vat"),
    currentPrice: $("#currentPrice"),
    rounding: $("#rounding")
  };

  const output = {
    status: $("#result-status"),
    finalPrice: $("#final-price"),
    priceBeforeVat: $("#price-before-vat"),
    totalCost: $("#total-cost"),
    estimatedProfit: $("#estimated-profit"),
    realMargin: $("#real-margin"),
    feesTotal: $("#fees-total"),
    breakEven: $("#break-even"),
    currentScenario: $("#current-scenario"),
    currentScenarioText: $("#current-scenario-text")
  };

  const money = new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  function readNumber(input) {
    const value = Number.parseFloat(input.value);
    return Number.isFinite(value) && value >= 0 ? value : 0;
  }

  function formatPercent(value) {
    if (!Number.isFinite(value)) return "0%";
    return `${value.toFixed(2)}%`;
  }

  function roundUp(value, multiple) {
    const m = Number(multiple) || 1;
    if (m <= 1) return value;
    return Math.ceil(value / m) * m;
  }

  function setStatus(type, text) {
    output.status.className = "result-status";
    if (type) output.status.classList.add(type);
    output.status.textContent = text;
  }

  function calculateAtPrice(finalPrice, data) {
    const priceBeforeVat = data.vatRate > 0 ? finalPrice / (1 + data.vatRate) : finalPrice;
    const platformFeeAmount = priceBeforeVat * data.platformRate;
    const paymentFeeAmount = priceBeforeVat * data.paymentRate + data.fixedFee;
    const discountAmount = priceBeforeVat * data.discountRate;
    const feesTotal = platformFeeAmount + paymentFeeAmount + discountAmount;
    const estimatedProfit = priceBeforeVat - feesTotal - data.totalCost;
    const realMargin = priceBeforeVat > 0 ? (estimatedProfit / priceBeforeVat) * 100 : 0;

    return {
      priceBeforeVat,
      feesTotal,
      estimatedProfit,
      realMargin
    };
  }

  function calculate() {
    const data = {
      cost: readNumber(fields.cost),
      packaging: readNumber(fields.packaging),
      shipping: readNumber(fields.shipping),
      otherCosts: readNumber(fields.otherCosts),
      profitPercent: readNumber(fields.profitPercent),
      platformRate: readNumber(fields.platformFee) / 100,
      paymentRate: readNumber(fields.paymentFee) / 100,
      fixedFee: readNumber(fields.fixedFee),
      discountRate: readNumber(fields.discount) / 100,
      vatRate: readNumber(fields.vat) / 100,
      currentPrice: readNumber(fields.currentPrice),
      rounding: readNumber(fields.rounding)
    };

    data.totalCost = data.cost + data.packaging + data.shipping + data.otherCosts;
    const desiredProfit = data.totalCost * (data.profitPercent / 100);
    const totalVariableRate = data.platformRate + data.paymentRate + data.discountRate;

    if (data.totalCost <= 0) {
      setStatus("warning", "Agrega al menos un costo para calcular");
      return;
    }

    if (totalVariableRate >= 0.95) {
      setStatus("danger", "Las comisiones/descuentos son demasiado altos");
      return;
    }

    const priceBeforeVatRaw = (data.totalCost + desiredProfit + data.fixedFee) / (1 - totalVariableRate);
    const finalPriceRaw = priceBeforeVatRaw * (1 + data.vatRate);
    const finalPriceRounded = roundUp(finalPriceRaw, data.rounding);
    const calculated = calculateAtPrice(finalPriceRounded, data);
    const breakEvenBeforeVat = (data.totalCost + data.fixedFee) / (1 - totalVariableRate);
    const breakEvenFinal = roundUp(breakEvenBeforeVat * (1 + data.vatRate), data.rounding);

    output.finalPrice.textContent = money.format(finalPriceRounded);
    output.priceBeforeVat.textContent = money.format(calculated.priceBeforeVat);
    output.totalCost.textContent = money.format(data.totalCost);
    output.estimatedProfit.textContent = money.format(calculated.estimatedProfit);
    output.realMargin.textContent = formatPercent(calculated.realMargin);
    output.feesTotal.textContent = money.format(calculated.feesTotal);
    output.breakEven.textContent = money.format(breakEvenFinal);

    if (calculated.estimatedProfit <= 0) {
      setStatus("danger", "Riesgo: este precio podría dejar pérdida");
    } else if (calculated.realMargin < 10) {
      setStatus("warning", "Cuidado: margen bajo");
    } else {
      setStatus("good", "Precio viable con estos datos");
    }

    if (data.currentPrice > 0) {
      const current = calculateAtPrice(data.currentPrice, data);
      output.currentScenario.hidden = false;
      const resultText = current.estimatedProfit >= 0
        ? `Si vendes en ${money.format(data.currentPrice)}, tu utilidad estimada sería de ${money.format(current.estimatedProfit)} y tu margen aproximado sería ${formatPercent(current.realMargin)}.`
        : `Si vendes en ${money.format(data.currentPrice)}, podrías perder aproximadamente ${money.format(Math.abs(current.estimatedProfit))}. Revisa costo, comisión o precio.`;
      output.currentScenarioText.textContent = resultText;
    } else {
      output.currentScenario.hidden = true;
      output.currentScenarioText.textContent = "";
    }
  }

  function resetOutputs() {
    setTimeout(() => {
      setStatus("", "Listo para calcular");
      output.finalPrice.textContent = "$0.00";
      output.priceBeforeVat.textContent = "$0.00";
      output.totalCost.textContent = "$0.00";
      output.estimatedProfit.textContent = "$0.00";
      output.realMargin.textContent = "0%";
      output.feesTotal.textContent = "$0.00";
      output.breakEven.textContent = "$0.00";
      output.currentScenario.hidden = true;
      output.currentScenarioText.textContent = "";
    }, 0);
  }

  calculateBtn.addEventListener("click", calculate);
  form.addEventListener("input", calculate);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    calculate();
  });
  resetBtn.addEventListener("click", resetOutputs);

  navToggle.addEventListener("click", () => {
    const isOpen = navMenu.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navMenu.addEventListener("click", (event) => {
    if (event.target.tagName === "A") {
      navMenu.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    }
  });

  calculate();
})();
