import React, { Component } from "react";
import * as d3 from "d3";

class InteractiveStreamGraph extends Component {
  componentDidUpdate() {
    const chartData = this.props.csvData;
    if (!chartData || chartData.length === 0) return;

    const container = d3.select(".svg_parent");

    container.selectAll("*").remove(); // Clear previous contents

    const llmModels = ["GPT-4", "Gemini", "PaLM-2", "Claude", "LLaMA-3.1"];
    const colors = { "GPT-4": "#e41a1c", "Gemini": "#377eb8", "PaLM-2": "#4daf4a", "Claude": "#984ea3", "LLaMA-3.1": "#ff7f00" };

    //set up dimensions
    const margin = { top: 100, right: 80, bottom: 20, left: 60 };
    const width = 600 - margin.left - margin.right;
    const height = 500 - margin.top - margin.bottom;

    const svg = container
      .attr("width", 600)
      .attr("height", 500)
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    const xScale = d3.scaleTime()
      .domain(d3.extent(chartData, d => d.Date))
      .range([0, width]);

    // Stack generator
    const stack = d3.stack()
      .keys(llmModels)
      .offset(d3.stackOffsetWiggle);
    const series = stack(chartData);

    // Y Scale
    const yMin = d3.min(series, layer => d3.min(layer, d => d[0]));
    const yMax = d3.max(series, layer => d3.max(layer, d => d[1]));
    const yScale = d3.scaleLinear()
      .domain([yMin-10, yMax])
      .range([height, 0]);

    // Area generator
    const area = d3.area()
      .x(d => xScale(d.data.Date))
      .y0(d => yScale(d[0]))
      .y1(d => yScale(d[1]))
      .curve(d3.curveCardinal);

    // streamgraph layers
    const layers = svg.selectAll(".layer").data(series).join("path")
      .attr("d", area)
      .attr("fill", d => colors[d.key])

    const xAxis = d3.axisBottom(xScale)
      .ticks(d3.timeMonth.every(1))
      .tickFormat(d3.timeFormat("%b"));

    svg.append("g")
      .attr("transform", `translate(0,${height})`)
      .call(xAxis)
      .selectAll("text")
      .style("font-size", "12px")
      .style("text-anchor", "middle");

    //legend
    const legend = container.append("g")
      .attr("transform", `translate(${width + margin.left + 10}, ${margin.top})`);

    const legendItems = legend.selectAll(".legend-item").data(llmModels.slice().reverse()).join("g")
      .attr("transform", (d, i) => `translate(0, ${i * 25})`);

    legendItems.selectAll("rect").data(d => [d]).join("rect")
      .attr("width", 15)
      .attr("height", 15)
      .attr("fill", d => colors[d]);

    legendItems.selectAll("text").data(d => [d]).join("text")
      .attr("x", 20)
      .attr("y", 12)
      .text(d => d)
      .style("font-size", "12px")
      .attr("alignment-baseline", "middle");

    //tooltip
    const tooltip = d3.select("body").append("div")
      .style("position", "absolute")
      .style("visibility", "hidden")
      .style("background", "white")
      .style("border", "1px solid #ccc")
      .style("padding", "10px")
      .style("border-radius", "4px")
      .style("box-shadow", "2px 2px 5px rgba(0,0,0,0.2)")
      .style("font-size", "12px")
      .style("z-index", "1000");

    layers
      .on("mouseover", function(event, d) {
        const hoveredModel = d.key;
        showTooltip(event, hoveredModel);
      })
      .on("mousemove", function(event, d) {
        const hoveredModel = d.key;
        showTooltip(event, hoveredModel);
      })
      .on("mouseout", function() {
        tooltip.style("visibility", "hidden");
      });

    function showTooltip(event, hoveredModel) {
      tooltip.style("visibility", "visible")
        .style("left", (event.pageX + 10) + "px")
        .style("top", (event.pageY - 20) + "px");

      tooltip.html(""); // Clear previous content

      //mini chart dimensions
      const miniWidth = 180;
      const miniHeight = 100;
      const miniMargin = { top: 10, right: 10, bottom: 25, left: 35 };
      const innerW = miniWidth - miniMargin.left - miniMargin.right;
      const innerH = miniHeight - miniMargin.top - miniMargin.bottom;

      const miniSvg = tooltip.append("svg")
        .attr("width", miniWidth)
        .attr("height", miniHeight);

      tooltip.append("div")
        .style("font-weight", "bold")
        .style("margin-bottom", "5px")
        .style("text-align", "center")
        .style("color", colors[hoveredModel])
        .text(hoveredModel);

      const miniG = miniSvg.append("g")
        .attr("transform", `translate(${miniMargin.left},${miniMargin.top})`);

      const miniX = d3.scaleBand()
        .domain(chartData.map(d => d.Date))
        .range([0, innerW])
        .padding(0.2);

      const maxY = d3.max(chartData, d => d[hoveredModel]);
      const miniY = d3.scaleLinear()
        .domain([0, maxY])
        .range([innerH, 0]);

      miniG.selectAll(".mini-bar").data(chartData).join("rect")
        .attr("x", d => miniX(d.Date))
        .attr("y", d => miniY(d[hoveredModel]))
        .attr("width", miniX.bandwidth())
        .attr("height", d => innerH - miniY(d[hoveredModel]))
        .attr("fill", colors[hoveredModel]);

      miniG.append("g")
        .attr("transform", `translate(0,${innerH})`)
        .call(d3.axisBottom(miniX)
          .tickValues(chartData.map(d => d.Date))
          .tickFormat(d3.timeFormat("%b")))
        .selectAll("text")
        .style("font-size", "8px")
        .attr("transform", "rotate(-45)")
        .attr("text-anchor", "end");

      miniG.append("g")
        .call(d3.axisLeft(miniY).ticks(4))
        .selectAll("text")
        .style("font-size", "8px");
    }
  }

  render() {
    return (
      <svg style={{ width: 600, height: 500 }} className="svg_parent"></svg>
    );
  }
}

export default InteractiveStreamGraph;