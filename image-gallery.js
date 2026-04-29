define([
    "qlik",
    "jquery",
    "css!./image-gallery.css"
],
    function (qlik, $) {
        'use strict';

        return {
            initialProperties: {
                qHyperCubeDef: {
                    qDimensions: [],
                    qMeasures: [],
                    qInitialDataFetch: [{
                        qWidth: 20,
                        qHeight: 500
                    }]
                }
            },
            definition: {
                type: "items",
                component: "accordion",
                items: {
                    dimensions: {
                        uses: "dimensions",
                        min: 1,
                        max: 2
                    },
                    measures: {
                        uses: "measures",
                        min: 0,
                        max: 5,
                        items: {
                            measureLocation: {
                                type: "string",
                                component: "dropdown",
                                label: "Location",
                                ref: "qDef.measureLocation",
                                options: [
                                    { value: "front", label: "Front Face" },
                                    { value: "back", label: "Back Face" }
                                ],
                                defaultValue: "back"
                            }
                        }
                    },
                    sorting: {
                        uses: "sorting"
                    },
                    settings: {
                        uses: "settings",
                        items: {
                            design: {
                                type: "items",
                                label: "Design",
                                items: {
                                    gridColumns: {
                                        type: "integer",
                                        label: "Columns per row",
                                        ref: "design.gridColumns",
                                        defaultValue: 4,
                                        min: 1,
                                        max: 12
                                    },
                                    gridRows: {
                                        type: "integer",
                                        label: "Rows per view",
                                        ref: "design.gridRows",
                                        defaultValue: 3,
                                        min: 1,
                                        max: 12
                                    },
                                    imageFit: {
                                        type: "string",
                                        component: "dropdown",
                                        label: "Image Fit",
                                        ref: "design.imageFit",
                                        options: [
                                            { value: "cover", label: "Cover (fill & crop)" },
                                            { value: "contain", label: "Contain (fit fully)" },
                                            { value: "fill", label: "Fill (stretch)" },
                                            { value: "scale-down", label: "Scale Down" },
                                            { value: "none", label: "None (original size)" }
                                        ],
                                        defaultValue: "cover"
                                    },
                                    imagePosition: {
                                        type: "string",
                                        component: "dropdown",
                                        label: "Image Position",
                                        ref: "design.imagePosition",
                                        options: [
                                            { value: "center", label: "Center" },
                                            { value: "top", label: "Top" },
                                            { value: "bottom", label: "Bottom" },
                                            { value: "left", label: "Left" },
                                            { value: "right", label: "Right" },
                                            { value: "top left", label: "Top Left" },
                                            { value: "top right", label: "Top Right" },
                                            { value: "bottom left", label: "Bottom Left" },
                                            { value: "bottom right", label: "Bottom Right" }
                                        ],
                                        defaultValue: "center"
                                    },
                                    imageBackground: {
                                        type: "string",
                                        label: "Image Background (for Contain/Scale-Down)",
                                        ref: "design.imageBackground",
                                        defaultValue: "#2b2b2b",
                                        expression: "optional"
                                    },
                                    enableFlip: {
                                        type: "boolean",
                                        label: "Enable Hover Flip",
                                        ref: "design.enableFlip",
                                        defaultValue: true
                                    }
                                }
                            },
                            containerStyles: {
                                type: "items",
                                label: "Container Styles",
                                items: {
                                    backgroundColor: {
                                        type: "string",
                                        label: "Background Color",
                                        ref: "settings.containerStyles.backgroundColor",
                                        defaultValue: "transparent",
                                        expression: "optional"
                                    },
                                    borderEnabled: {
                                        type: "boolean",
                                        label: "Enable Border",
                                        ref: "settings.containerStyles.borderEnabled",
                                        defaultValue: false
                                    },
                                    borderColor: {
                                        type: "string",
                                        label: "Border Color",
                                        ref: "settings.containerStyles.borderColor",
                                        defaultValue: "#ccc",
                                        show: function (data) {
                                            return data.settings && data.settings.containerStyles && data.settings.containerStyles.borderEnabled;
                                        }
                                    },
                                    borderWidth: {
                                        type: "integer",
                                        label: "Border Width (px)",
                                        ref: "settings.containerStyles.borderWidth",
                                        defaultValue: 1,
                                        show: function (data) {
                                            return data.settings && data.settings.containerStyles && data.settings.containerStyles.borderEnabled;
                                        }
                                    },
                                    borderRadius: {
                                        type: "integer",
                                        label: "Border Radius (px)",
                                        ref: "settings.containerStyles.borderRadius",
                                        defaultValue: 0
                                    }
                                }
                            }
                        }
                    }
                }
            },
            support: {
                snapshot: true,
                export: true,
                exportData: true
            },
            paint: function ($element, layout) {
                var self = this;
                var numDims = layout.qHyperCube.qDimensionInfo.length;
                var numMsrs = layout.qHyperCube.qMeasureInfo.length;
                var neededWidth = numDims + numMsrs;

                var currentDataPage = (layout.qHyperCube.qDataPages && layout.qHyperCube.qDataPages.length > 0) ? layout.qHyperCube.qDataPages[0] : null;
                var currentWidth = (currentDataPage && currentDataPage.qMatrix && currentDataPage.qMatrix.length > 0) ? currentDataPage.qMatrix[0].length : 0;

                var totalRows = layout.qHyperCube.qSize.qcy;

                // Ensure our cache object exists on the extension instance
                if (!this._cache) {
                    this._cache = {
                        contentSig: null,
                        gridSig: null
                    };
                }

                // Check for missing data -> Fetch -> Proceed
                if (totalRows > 0 && (currentWidth < neededWidth)) {
                    return this.backendApi.getData([{ qTop: 0, qLeft: 0, qWidth: 20, qHeight: 500 }])
                        .then(function (dataPages) {
                            if (dataPages && dataPages.length > 0) {
                                proceed(dataPages[0].qMatrix);
                            }
                        });
                } else {
                    if (currentDataPage) {
                        proceed(currentDataPage.qMatrix);
                    } else {
                        proceed([]);
                    }
                    return qlik.Promise.resolve();
                }

                function proceed(qMatrix) {
                    // 1. ALWAYS Apply Styling (Fast)
                    applyStyles();

                    if (!qMatrix) qMatrix = [];

                    // 2. Generate Signatures
                    // Content Signature: Rows + Measure Config (Titles/Locations)
                    var sigContent = qMatrix.length + "-" + JSON.stringify(layout.qHyperCube.qMeasureInfo);

                    // Grid Signature: Cols x Rows
                    var cols = (layout.design && layout.design.gridColumns) ? layout.design.gridColumns : 4;
                    var rows = (layout.design && layout.design.gridRows) ? layout.design.gridRows : 3;
                    if (cols < 1) cols = 1;
                    if (rows < 1) rows = 1;
                    var sigGrid = cols + "x" + rows;

                    // 3. Smart Render Decisions
                    var needsContentRebuild = (sigContent !== self._cache.contentSig);
                    // Note: If content is rebuilt, we don't need separate grid update.
                    // If content matches but Grid settings changed -> Resize only.
                    var needsGridResize = (sigGrid !== self._cache.gridSig) && !needsContentRebuild;

                    if (needsContentRebuild) {
                        renderFullContent(qMatrix, cols, rows);
                        // Re-apply per-card styles to freshly-created elements.
                        applyStyles();
                        self._cache.contentSig = sigContent;
                        self._cache.gridSig = sigGrid;
                    } else if (needsGridResize) {
                        updateGridDimensions(cols, rows);
                        self._cache.gridSig = sigGrid;
                    }
                    // If neither, we just applied styles and are done!
                }

                function applyStyles() {
                    var $innerObject = $element.closest('.qv-inner-object');
                    var $objectArticle = $element.closest('.qv-object');

                    var cStyles = (layout.settings && layout.settings.containerStyles) ? layout.settings.containerStyles : {};

                    // Image fit / position / background
                    var design = layout.design || {};
                    var imageFit = design.imageFit || 'cover';
                    var imagePosition = design.imagePosition || 'center';
                    var imageBackground = design.imageBackground || '#2b2b2b';
                    var enableFlip = (design.enableFlip !== false);

                    $element.find('.dota-hero-image').css({
                        'object-fit': imageFit,
                        'object-position': imagePosition,
                        'background-color': imageBackground
                    });

                    $element.find('.dota-hero-card-front').css('background-color', imageBackground);

                    $element.find('.dota-hero-card').toggleClass('no-flip', !enableFlip);

                    if ($innerObject.length > 0) {
                        if (cStyles.backgroundColor) {
                            $innerObject.css('background-color', cStyles.backgroundColor);
                        }
                        if (cStyles.borderRadius) {
                            $innerObject.css('border-radius', cStyles.borderRadius + 'px');
                        }
                    }

                    if ($objectArticle.length > 0) {
                        if (cStyles.borderEnabled) {
                            var bString = (cStyles.borderWidth || 1) + 'px solid ' + (cStyles.borderColor || '#ccc');
                            $objectArticle.css('border', bString);
                            if (cStyles.borderRadius) {
                                $objectArticle.css('border-radius', cStyles.borderRadius + 'px');
                            }
                        } else {
                            // Optional: remove border if disabled, but be careful of defaults
                            // $objectArticle.css('border', 'none');
                        }
                    }
                }

                function updateGridDimensions(cols, rows) {
                    var gap = 15;
                    var widthStr = "calc((100% - " + ((cols - 1) * gap) + "px) / " + cols + ")";
                    var heightStr = "calc((100% - " + ((rows - 1) * gap) + "px) / " + rows + ")";

                    $element.find('.dota-hero-card').css({
                        'width': widthStr,
                        'height': heightStr
                    });
                }

                function renderFullContent(qMatrix, cols, rows) {
                    $element.empty();

                    // We still need the wrapper structure internal styling? No, we moved it out.
                    // But we still need the wrapper div for structure if we want.
                    // Actually, keep the wrapper structure for flex layout consistency, 
                    // just don't style it with container styles.
                    var $wrapper = $('<div class="dota-hero-wrapper" style="width:100%; height:100%; box-sizing:border-box; overflow:hidden;"></div>');
                    // No styles on wrapper

                    var $container = $('<div class="dota-hero-gallery-container"></div>');
                    $wrapper.append($container);
                    $element.append($wrapper);

                    if (!qMatrix || qMatrix.length === 0) return;

                    var measures = layout.qHyperCube.qMeasureInfo;

                    // Classification of Measures
                    var frontMeasuresIndices = [];
                    var backMeasuresIndices = [];

                    measures.forEach(function (m, index) {
                        var loc = m.measureLocation;
                        if (loc === 'front') {
                            frontMeasuresIndices.push(index);
                        } else if (loc === 'back') {
                            backMeasuresIndices.push(index);
                        } else {
                            if (index === 0) frontMeasuresIndices.push(index);
                            else backMeasuresIndices.push(index);
                        }
                    });

                    var gap = 15;
                    var widthStr = "calc((100% - " + ((cols - 1) * gap) + "px) / " + cols + ")";
                    var heightStr = "calc((100% - " + ((rows - 1) * gap) + "px) / " + rows + ")";

                    qMatrix.forEach(function (row) {
                        var heroNameDim = row[0];
                        var heroName = heroNameDim.qText;

                        var imageUrl = "";
                        if (row.length > 1 && row[1].qText) {
                            imageUrl = row[1].qText;
                        } else {
                            imageUrl = 'https://via.placeholder.com/200x150?text=' + encodeURIComponent(heroName);
                        }

                        var $card = $('<div class="dota-hero-card"></div>');
                        $card.css('width', widthStr);
                        $card.css('height', heightStr);

                        var $cardInner = $('<div class="dota-hero-card-inner"></div>');

                        // --- FRONT FACE ---
                        var $front = $('<div class="dota-hero-card-face dota-hero-card-front"></div>');

                        var $img = $('<img class="dota-hero-image" />');
                        $img.attr('src', imageUrl);
                        $img.attr('alt', heroName);
                        $img.on('error', function () {
                            $(this).attr('src', 'https://via.placeholder.com/200x150?text=' + encodeURIComponent(heroName));
                        });
                        $front.append($img);

                        var $infoFront = $('<div class="dota-hero-info-front"></div>');
                        var $name = $('<div class="dota-hero-name"></div>').text(heroName);
                        $infoFront.append($name);

                        // Render Front Measures
                        var dimCount = layout.qHyperCube.qDimensionInfo.length;

                        frontMeasuresIndices.forEach(function (mIndex) {
                            if (row.length > dimCount + mIndex && row[dimCount + mIndex]) {
                                var mLabel = measures[mIndex].qFallbackTitle;
                                var mValue = row[dimCount + mIndex].qText || row[dimCount + mIndex].qNum || "-";

                                var $statItem = $('<div class="dota-hero-stat-item"></div>');
                                var $labelSpan = $('<span class="dota-hero-stat-label"></span>').text(mLabel + ":");
                                var displayValue = mValue.length > 15 ? mValue.substring(0, 12) + "..." : mValue;
                                var $valueSpan = $('<span class="dota-hero-stat-value"></span>').text(displayValue);
                                $statItem.append($labelSpan).append($valueSpan);

                                $infoFront.append($statItem);
                            }
                        });

                        $front.append($infoFront);

                        // --- BACK FACE ---
                        var $back = $('<div class="dota-hero-card-face dota-hero-card-back"></div>');
                        var $statsContainer = $('<div class="dota-hero-stats-container"></div>');

                        // Render Back Measures
                        backMeasuresIndices.forEach(function (mIndex) {
                            if (row.length > dimCount + mIndex && row[dimCount + mIndex]) {
                                var mLabel = measures[mIndex].qFallbackTitle;
                                var mValue = row[dimCount + mIndex].qText || row[dimCount + mIndex].qNum || "-";

                                var $statItem = $('<div class="dota-hero-stat-item"></div>');
                                var $labelSpan = $('<span class="dota-hero-stat-label"></span>').text(mLabel + ":");
                                var $valueSpan = $('<span class="dota-hero-stat-value"></span>').text(mValue);
                                $statItem.append($labelSpan).append($valueSpan);

                                $statsContainer.append($statItem);
                            }
                        });

                        if ($statsContainer.children().length === 0) {
                            if (backMeasuresIndices.length > 0) {
                                $statsContainer.append($('<div style="font-size:12px; color: #ffeb3b;">No Data</div>'));
                            } else {
                                $statsContainer.append($('<div style="font-size:12px; opacity:0.7;">No stats on back</div>'));
                            }
                        }
                        $back.append($statsContainer);

                        $cardInner.append($front);
                        $cardInner.append($back);
                        $card.append($cardInner);
                        $container.append($card);

                        $card.click(function () {
                            if (heroNameDim.qElemNumber >= 0) {
                                self.backendApi.selectValues(0, [heroNameDim.qElemNumber], true);
                            }
                        });
                    });
                }
            }
        }
    });
