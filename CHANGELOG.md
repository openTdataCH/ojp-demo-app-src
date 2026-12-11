# CHANGELOG 

OJP-Demo URL: https://opentdatach.github.io/ojp-demo-app/

----

11.December 2026
- Map floor switcher - [PR #439](https://github.com/openTdataCH/ojp-demo-app-src/pull/439)
  - adds map floor controller based on the viewport coords and zoom level
  - harmonize map animation and transitions
- New report issue mechanism - [PR #411](https://github.com/openTdataCH/ojp-demo-app-src/pull/411)
  - adds `new-issue-flow` flag to allow reporting of journey search issues via Github issues
  - keep current in-app reporting form as the default

4.December 2026
- Update map layers - [PR #487](https://github.com/openTdataCH/ojp-demo-app-src/pull/438)
  - fix `address` type LIR requests for OJP v1, OJP v2 - [Fix display of LIR address #422](https://github.com/openTdataCH/ojp-demo-app-src/issues/422)

3.December 2026
- Update Service Boarding - [PR #437](https://github.com/openTdataCH/ojp-demo-app-src/pull/437)
  - display `NoAlightingAtStop`, `NoBoardingAtStop` for service call stops - [Show "NoBoardingAtStop" in TIR and SER #181](https://github.com/openTdataCH/ojp-demo-app-src/issues/181)
  - harmonize the XML popover dialog config
  - reuse stop calls template

2.December 2026
- Updates map appearance - [PR #436](https://github.com/openTdataCH/ojp-demo-app-src/pull/436)
  - replaced the hidden footer markup with reusable Angular map controls across Journey Search, Station Board, and Trip Info
  - added a Service route toggle to the Station Board map and moved Trip Info’s default and external LinkProjection toggles into Map Layers.
  - the Station Board centers on the resolved stop or fits the full search-radius circle without animation
  - map fitting now accounts for visible controls and skips unnecessary moves when the bounds already fit

30.November 2026
- Update StationBoard - [PR #435](https://github.com/openTdataCH/ojp-demo-app-src/pull/435)
  - search the Station Board by stop or map point with an adjustable radius - [Station Board: allow to search departures for coords input
#408](https://github.com/openTdataCH/ojp-demo-app-src/issues/408)
  - show detailed routes with the current stop projected onto the line.
  - add transport icons and expandable stop lists
  - keep search settings in links and preserve shapes=yes across tabs and backend switches

27.November 2026
- Update XML Formatter - [PR #434](https://github.com/openTdataCH/ojp-demo-app-src/pull/434)
  - removes deprecated `XSLTProcessor` and start using [https://github.com/chrisbottin/xml-formatter](xml-formatter) for XML formatting

16.November 2026
- Fix TRR requests - [PR #433](https://github.com/openTdataCH/ojp-demo-app-src/pull/433)
  - updates OJP `Trip` required params by the server
- Update basemaps - [PR #431](https://github.com/openTdataCH/ojp-demo-app-src/pull/431)
  - use `basemap_bright` [geOps](https://developer.geops.io/apis/maps) map style
  - updates map control attribution

13.November 2026
- External LinkProjection in TIR, TRR - [PR #430](https://github.com/openTdataCH/ojp-demo-app-src/pull/430)
  - add optional external LinkProjection fetching for TripInfoRequest and TripInfoRequest requests
  - add checkboxes to show or hide each projection
  - adds footer external shapes flag toggle
  - adds no map background for easier comparison

6.November 2026
- Updates situations - [PR #426](https://github.com/openTdataCH/ojp-demo-app-src/pull/426)
  - use new OJP SDKs to reflect new PTSituation TextualContent structure
  - ensure `TextualContent` texts follows the PtSituation element structure schema. Retain only the current language texts
  - removes prev hacks and refactor situation displaying, use a shared component
- Adds support for accesibile journeys - [Feature: TR with barrierefrei mode #396](https://github.com/openTdataCH/ojp-demo-app-src/issues/396), [PR #428](https://github.com/openTdataCH/ojp-demo-app-src/pull/428)
  - adds an “Accessible journeys” checkbox in the advanced menu and save its selection in the URL via `is_accesible=yes` param
  - adds `Shape #3` for accessible transfer and walking legs, using the shape provider’s accessibility option
- Language Switcher - [GUI Language selector #423](https://github.com/openTdataCH/ojp-demo-app-src/issues/423), [PR #429](https://github.com/openTdataCH/ojp-demo-app-src/pull/429)
  - adds language switcher in GUI

5.November 2026
- Fix via model - [Fix via param #417](https://github.com/openTdataCH/ojp-demo-app-src/issues/417), [PR #425](https://github.com/openTdataCH/ojp-demo-app-src/pull/425)
  - clears trip via locations when via stop is removed

2.November 2026
- Fix station board platform - [PR #424](https://github.com/openTdataCH/ojp-demo-app-src/pull/424)
  - use realtime info when available

23.October 2026 - [PR #420](https://github.com/openTdataCH/ojp-demo-app-src/pull/420)
- Update TimedLegs
  - fixed bug to use estimatedQuay instead of plannedQuay for real-time platform updates

20.October 2026
- Fix OJP v1 OnDemand - [PR #418](https://github.com/openTdataCH/ojp-demo-app-src/pull/418)
  - the XML parser can return numeric codes for on-demand service attributes
  - adds fallback for BBOX zoom to use LinkProjection endpoints when available
  - by default display also bus LinkProjection as precise polylines

6.October 2026
- New Basemap - [PR #415](https://github.com/openTdataCH/ojp-demo-app-src/pull/415), [TR: Explore other providers for LinkProjection display #310](https://github.com/openTdataCH/ojp-demo-app-src/issues/310)
  - use [geOps](https://developer.geops.io/apis/maps) map style variation of `base_bright_v2`
  - migrate to use `maplibre-gl` map library
  - display individual legs debug XML popover
  - adds `full-screen` display mode

18.September 2026
- Updates TripInfo detail page - [PR #414](https://github.com/openTdataCH/ojp-demo-app-src/pull/412)
  - display visuals if isCancelled, hasDeviation, isUnplanned

17.September 2026
- Separate secrets - [PR #412](https://github.com/openTdataCH/ojp-demo-app-src/pull/412)
  - use different secret key for OJP 2.0 stage
- Updates custom XML response parser - [PR #413](https://github.com/openTdataCH/ojp-demo-app-src/pull/413)
  - parse also TRR custom XML response and display trips

02.September 2026
- Fix Station Board - [PR #406](https://github.com/openTdataCH/ojp-demo-app-src/pull/406)
  - fix custom SER XML response parsing
- Fix shapes provider - [PR #407](https://github.com/openTdataCH/ojp-demo-app-src/pull/407)
  - use `atlas` param for all mots, dont exclude walk

21.August 2026 - [PR #403](https://github.com/openTdataCH/ojp-demo-app-src/pull/403)
- Update display shapes
  - adds trip toggle shapes provider

20.August 2026 - [TR - additional filter for coach (instead of bus) #400](https://github.com/openTdataCH/ojp-demo-app-src/issues/400), [PR #402](https://github.com/openTdataCH/ojp-demo-app-src/pull/402)
- Update TR filters
  - adds `coach` PtMode filter

13.August 2026
- Order stages - [PR #399](https://github.com/openTdataCH/ojp-demo-app-src/pull/399)
  - `PROD`, `INT`, `TEST`, `DEV`
- Improve leg endpoint names - [geOps with SLOID-LegProjection #377](https://github.com/openTdataCH/ojp-demo-app-src/issues/377), [PR #397](https://github.com/openTdataCH/ojp-demo-app-src/pull/397)
  - unify handling of endpoint names for Continuous / Transfer legs
- Improve shapes provider - [PR #398](Improve shapes provider API- #398)
  - use sloids whenever is possible
  - use `atlas=true` for TimedLeg with exclusive sloids

30.July 2026
- Improves ShapesProvider - [geOps with SLOID-LegProjection
 #377](https://github.com/openTdataCH/ojp-demo-app-src/issues/377), [PR #393](https://github.com/openTdataCH/ojp-demo-app-src/pull/393)
 - use StopPlace refs (sloids) when available
- Fix shared bicycles count - [PR #395](https://github.com/openTdataCH/ojp-demo-app-src/pull/395)
  - adds workarounds for handling shared bicycles vehicles count
  - counts also the number of electric vehicles, uses suffix-based approach to determine that
  - updates provider handlers for OJP v1.0

9.July 2026
- Updates TripInfo - [PR #391](https://github.com/openTdataCH/ojp-demo-app-src/pull/391)
  - shows situations in TripInfo result

8.July 2026
- Patch situations - [PR #390](https://github.com/openTdataCH/ojp-demo-app-src/pull/390)
  - use temp hack to allow parsing of the new SIRI-SX situations

7.July 2026
- Extend linked URLs - [PR #389](https://github.com/openTdataCH/ojp-demo-app-src/pull/389)
  - adds support to call ZVV url with plain coordinates
  - adds ZVV equivalent URL to station board

29.June 2026
- Improve Service Attributes icons - [PR #388](https://github.com/openTdataCH/ojp-demo-app-src/pull/388)
  - adds SBB Angular custom icon resolver to use latest icons from http://icons.app.sbb.ch/

17.June 2026
- Updates TR defaults - [PR #387](https://github.com/openTdataCH/ojp-demo-app-src/pull/387)
  - use sloids for endpoints
  - remove BETA from `REQUESTOR_REF`

16.June 2026
- Updates TR OJP 1.0 - [PR #386](https://github.com/openTdataCH/ojp-demo-app-src/pull/386)
  - correct convert `RailSubmodeEnum` / `BusSubmode`, continousLeg service from OJP 2.0 to 1.0
  - handle `TransferLeg.guaranteedConnection` type

07.June 2026
- Updates report issue URL - [PR #385](https://github.com/openTdataCH/ojp-demo-app-src/pull/385)
  - use new host for the report issue URL

02.June 2026
- Updates stage display - [PR #384](https://github.com/openTdataCH/ojp-demo-app-src/pull/384)
  - display stage in the app header / title when needed (i.e. not default OJP2.0 V2-PROD)
  - removes `LA Beta` OJP 1.0 stage

29.May 2026
- Updates TripInfo Detail Page - [PR #383](https://github.com/openTdataCH/ojp-demo-app-src/pull/383)
  - display service attributes + occupancy in the TripInfo detail view - [Display Attribute + Occupancy in TripInfoRequest tab #382](https://github.com/openTdataCH/ojp-demo-app-src/issues/382)

24.April 2026
- Fix OJP 1.0 TR SharedMobility - [PR #381](https://github.com/openTdataCH/ojp-demo-app-src/pull/381)
  - fix shared mobility, taxi+limo modes in OJP v1.0
  - updates trip request build logic, use latest SDK

22.April 2026
- Updates TR modes - [PR #380](https://github.com/openTdataCH/ojp-demo-app-src/pull/380)
  - adds special icon for long-distance bus, metro
  - fix checks for auto-shuttle-train (ATZ) and ferry
  - unify code for computing `TripLegLineType` in ContinuousLeg service

08.April 2026
- Display example stops / trips - [PR #378](https://github.com/openTdataCH/ojp-demo-app-src/pull/378), [Add suggestions for SER / TIR pages #306](https://github.com/openTdataCH/ojp-demo-app-src/issues/306)
  - show random stops if no stop_id given
  - show random trips if no ref given

24.March 2026
- Remove merged legs - [PR #376](https://github.com/openTdataCH/ojp-demo-app-src/pull/376)
  - stop merging timed legs that have `remainInVehicle` transferType
  - handle in-place / display transfer types that are not `walk`

23.March 2026
- Adds fallback for linked URLs - [PR #374](https://github.com/openTdataCH/ojp-demo-app-src/pull/374), [PR #375](https://github.com/openTdataCH/ojp-demo-app-src/pull/375)
  - try to use current rendered trips to extract from/to places for linked urls that cant be resolved (because coords-coords searches) 
- Fix station board stage changes - [PR #372](https://github.com/openTdataCH/ojp-demo-app-src/pull/372)
  - fix station board change stage bug
  - when changing stages do a BBOX LIR to fetch the stop nearby from the new stage
  - keep current stage model in one place (UserTripService) - [PR #373](https://github.com/openTdataCH/ojp-demo-app-src/pull/373)

20.March 2026
- Improve TripInfo state - [PR #371](https://github.com/openTdataCH/ojp-demo-app-src/pull/371)
  - show error in case of empty JourneyRef
  - build a dummy XML request even if the journeyRef is not set
- Improve request params - [PR #370](https://github.com/openTdataCH/ojp-demo-app-src/pull/370)
  - round seconds, milliseconds for TR, SER request date

19.March 2026
- Updates query params - [PR #368](https://github.com/openTdataCH/ojp-demo-app-src/pull/368)
  - the GUI changes are reflected now directly in the URL query params
  - unify code to handle feature flags (OJP version, shapes provider, etc)
  - updates query params to support GUI changes (advanced features as well)

17.March 2026
- Extend linked URLs - [PR #367](https://github.com/openTdataCH/ojp-demo-app-src/pull/367)
  - fix SBB linked URL
  - adds BLS, ZVV compare urls
  - link to OJP v1,v2 goes to same URL with different `v` param
- Improve TR params - [PR #366](https://github.com/openTdataCH/ojp-demo-app-src/pull/366)
  - set `NumberOfResults` 0 only in "simple" mode (no advanced panel)
  - set the origin/destination min/max duration/distance only in advanced mode
  - set for walk monomodal (no advanced mode) a maxDuration of 5hrs

16.March 2026
- Fix TR walk - [PR #365](https://github.com/openTdataCH/ojp-demo-app-src/pull/365)
  - use `setWalkRequest()` payload modifier to send the TR params for walk requests 

13.March 2026
- TR BikeTransport - [PR #363](https://github.com/openTdataCH/ojp-demo-app-src/pull/363), [TR - biketransport param in GUI #357](https://github.com/openTdataCH/ojp-demo-app-src/issues/357)
  - allow in GUI / via request param `biketransport=yes` to set TR `BikeTransport` request param

10.March 2026
- Fix places init - [PR #361](https://github.com/openTdataCH/ojp-demo-app-src/pull/361)
  - allow correct place init when using custom backends
- Improves errors handling - [PR #360](https://github.com/openTdataCH/ojp-demo-app-src/pull/360)
  - catch errors for TR, TIR and SER requests and harmonize display
- Differentiate mono/multi modal between OJP versions - [PR #359](https://github.com/openTdataCH/ojp-demo-app-src/pull/359)
  - display Mono-/Multi-modal only for OJP v1
  - for OJP v2 use only a small version of monomodal types

18.February 2026
- Fix OJP TR car request - [PR #355](https://github.com/openTdataCH/ojp-demo-app-src/pull/355)
  - set CarRequest when for monomodal car requests
  - use ContinuousLeg  new methods to compute fallback for Place
  - use ContinuousLeg OJPv1 spec
- Extract Mapbox secrets - [PR #356](https://github.com/openTdataCH/ojp-demo-app-src/pull/356)
  - keep mapbox token in config (or in repo secrets)
  - adapt deploy pipeline to use mapbox repo secret

06.February 2026
- Fix CustomXML request/response - [PR #351](https://github.com/openTdataCH/ojp-demo-app-src/pull/351)
  - fix handling of custom request XML in TR, SER, TIR - [#326 Bug: Station Board custom XML request doesnt work](https://github.com/openTdataCH/ojp-demo-app-src/issues/326)

04.February 2026
- Fix transfer legs display on map - [PR #349](https://github.com/openTdataCH/ojp-demo-app-src/pull/349)
  - use same logic for ContinuousLeg/TransferLeg
- Optimize requests - [PR #348](https://github.com/openTdataCH/ojp-demo-app-src/pull/348)
  - use only one TR request, simplify logic
  - correct serialize of the Trip back to XML, fix for https://github.com/openTdataCH/ojp-sdk/issues/352

03.February 2026
- Updates ojp-js - [PR #347](https://github.com/openTdataCH/ojp-demo-app-src/pull/347)
  - use `ojp-sdk` SDK package, use `OJP` as SDK name

02.February 2026
- TR - patch trips with merged timed legs - [PR #345](https://github.com/openTdataCH/ojp-demo-app-src/pull/345)
  - adds departure data for intermediary points
- Migrate TR to use ojp-sdk-next - [PR #337](https://github.com/openTdataCH/ojp-demo-app-src/pull/337)
  - use TR from `ojp-sdk-next`, extract Trip, Leg + other related models from legacy SDK
  - removes `ojp-sdk-legacy` dependency
  - adds `TODOTRIPMIGRATION` note points for OJPv1 left-over features
  - other improvements
    - computes / display distance for transfer legs
    - fix via feature
    - catch `A__BU` Service attribute

28.January 2026
- TR shapes provider - adds floors - [PR #343](https://github.com/openTdataCH/ojp-demo-app-src/pull/343)
  - adds mapping file for sloids-floors to improve routing
  - improves shape provider results

23.January 2026
- updates TRR - [PR #342](https://github.com/openTdataCH/ojp-demo-app-src/pull/342)
  - remove the initial hack that discarded nonTimedLegs

22.January 2026
- updates TRR - [PR #338](https://github.com/openTdataCH/ojp-demo-app-src/pull/338)
  - includes LinkProjection for TRR calls
- updates TR - [PR #339](https://github.com/openTdataCH/ojp-demo-app-src/pull/339)
  - adds TripRequest `OptimisationMethod`

12.January 2026
- updates Shared Mobility Bicyles - [PR #336](https://github.com/openTdataCH/ojp-demo-app-src/pull/336)

30.December 2025
- fix LIR autocomplete stage - [PR #334](https://github.com/openTdataCH/ojp-demo-app-src/pull/334)
- fix Place handling - [PR #335](https://github.com/openTdataCH/ojp-demo-app-src/pull/335)
  - handle cases when the poi.name is missing, then use placeName
  - if placeName is missing then try to use the name from StopPlace or StopPoint
  - handle POI cases when for OJP2.0 we can have osmTag array

19.December 2025
- fix TripRefineRequest #2 - [PR #329](https://github.com/openTdataCH/ojp-demo-app-src/pull/329)
  - re-render the legs even if they are different than the original trip
- adds new stage - [PR #330](https://github.com/openTdataCH/ojp-demo-app-src/pull/330), [PR #331](https://github.com/openTdataCH/ojp-demo-app-src/pull/331)
- re-adds Shared Mobility Cars - [PR #332](https://github.com/openTdataCH/ojp-demo-app-src/pull/332)

18.December 2025
- fix TripRefineRequest legs update - [PR #327](https://github.com/openTdataCH/ojp-demo-app-src/pull/327)

17.December 2025
- use additional route shapes providers - [PR #323](https://github.com/openTdataCH/ojp-demo-app-src/pull/323)
  - allow to toggle display for different route shape providers
  - simplify logic to display map layers
- Updates SharedMobility - [PR #324](https://github.com/openTdataCH/ojp-demo-app-src/pull/324)
  - re-adds shared bicycles

08.December 2025
- when paginating, use last trip that has a `TimedLeg` - [PR #322](https://github.com/openTdataCH/ojp-demo-app-src/pull/322)
- catch race conditions when fares response were discarded after 2nd TR - [PR #321](https://github.com/openTdataCH/ojp-demo-app-src/pull/321)
- catch `fpl:sa-hl` icon which isnt available in [SBB angular v14](https://angular-v14.app.sbb.ch/angular/icon-overview) lib - [PR #320](https://github.com/openTdataCH/ojp-demo-app-src/pull/320)
- re-adds Shared Mobility Scooters - [PR #319](https://github.com/openTdataCH/ojp-demo-app-src/pull/319)

05.December 2025
- Support TR searches with AroundMe - [PR #314](https://github.com/openTdataCH/ojp-demo-app-src/pull/314)
  - adds GeoLocation support to `JourneyPointInputComponent`
  - re-use `JourneyPointInputComponent` also in StationBoard
  - adds `TopographicPlace`
  - easy clear text in input boxes
  - improves map helpers and bbox stops snapping
- Fix Location Autocomplete - [PR #316](https://github.com/openTdataCH/ojp-demo-app-src/pull/316)
  - fixed bug that occurred when geolocation was denied and user cant lookup places anymore

04.December 2025
- Fix map bounds/events handling - [PR #313](https://github.com/openTdataCH/ojp-demo-app-src/pull/313)
  - fix coords-coords map zoom + markers which weren't show 
  - optimize the location handling to location picker in TR
  - perform reverse geocoding lookup when dragging markers and try to snap to nearest stop

03.December 2025
- Use latest OJP SDKS - [PR #311](https://github.com/openTdataCH/ojp-demo-app-src/pull/311)
- Allow SLOIDs lookup in Station Board - [PR #312](https://github.com/openTdataCH/ojp-demo-app-src/pull/312)

24.November 2025
- Migrate LIR/SER to use ojp-sdk-next - [PR #303](https://github.com/openTdataCH/ojp-demo-app-src/pull/305)
  - migrate `LocationInformationRequest`, `StopEventRequest` requests / parsers to use `ojp-sdk-next` SDK
  - use new SDK constructs for `FareRequest`, `TripInfoRequest`, `TripRefineRequest` requests / parsers
  - extract shared models from legacy SDK: Place (Address, Location, PointOfInterest, StopPlace), Situation, StopEventResult, GeoPositionBBOX
  - use a consistent way to switch stages, versions between search/board/trip tabs

13.November 2025
- Patch OJPv1 requests - [PR #305](https://github.com/openTdataCH/ojp-demo-app-src/pull/305)
  - handle OJPv1 `GeneralAttributeSchema`
  - TIR - use OJPv1 `Location` schema for context locations

12.November 2025
- TR RailSubmode filter - [PR #304](https://github.com/openTdataCH/ojp-demo-app-src/pull/304)

3.November 2025
- Fix location pickup mobile - [PR #299](https://github.com/openTdataCH/ojp-demo-app-src/pull/299)
  - trigger update TripLocation only when we have a location
- Fix TR params - [PR #302](https://github.com/openTdataCH/ojp-demo-app-src/pull/302)
  - fix `Infeasible` typo - [Typo in trip status "Infeasable" #292](https://github.com/openTdataCH/ojp-demo-app-src/issues/292)
  - keep `customTransportMode` when dragging / recreating trip endpoints
  - if present, propagate v queryParam, for current permalink URL

24.October 2025
- Improve TR search for longer walking paths - [PR #294](https://github.com/openTdataCH/ojp-demo-app-src/pull/294)
  - always show min/max/duration/distance panel
  - allow `minDuration`, `maxDuration`, `minDistance`, `maxDistance` to be set by the user, propagate them in permalinks
  - when dragging the points try to keep the prev properties, i.e. min/max/distance/duration
- Updates NumberOfResults - [PR #298](https://github.com/openTdataCH/ojp-demo-app-src/pull/298)
  - New formula for NumberOfResults
    - if monomodal and PT => 5
    - if monomodal and NOT PT => 0
    - if not monomodal => 1
    - otherwise 5

25.September 2025
- Enhance OJP TR params - [PR #291](https://github.com/openTdataCH/ojp-demo-app-src/pull/291)
  - adds conditional code for OJP 2.0 walking, use min/max/duration/distance filters

24.September 2025
- Support for GF attribute - [GF attribute for big profile carTransportrail should be shown as well. #147](https://github.com/openTdataCH/ojp-demo-app-src/issues/147) - [PR #290](https://github.com/openTdataCH/ojp-demo-app-src/pull/290)
  - different icon for `A__GF` services
  - display attribute popup

19.September 2025
- Fix OJP2 monomodal walking - [#288](https://github.com/openTdataCH/ojp-demo-app-src/issues/288) - [PR #289](https://github.com/openTdataCH/ojp-demo-app-src/pull/289)
  - fix in the `ojp-sdk-legacy` SDK, use latest version

17.September 2025
- Enable Sharing Mobility in OJP2.0 - [Sharing for DemoApp OJP2.0 #285](https://github.com/openTdataCH/ojp-demo-app-src/issues/285) - [PR #286](https://github.com/openTdataCH/ojp-demo-app-src/pull/286)
  - for LIR, TR
  - fix `Debug XML` dialog, allow to send custom request XMLs
  - improve computation of endpoints and map behaviour

18.August 2025
- Fix double Leg/Bee-line - [Shows straight lines and link projection in IT-Routing #283](https://github.com/openTdataCH/ojp-sdk/issues/283) - [PR #284](https://github.com/openTdataCH/ojp-demo-app-src/pull/284)
  - improves trip leg rendering logic

12.August 2025
- Updates URLs - [PR #283](https://github.com/openTdataCH/ojp-demo-app-src/pull/283)
  - use otherVersionURL - no more beta v1, v2 concept
  - https://opentdatach.github.io/ojp-demo-app is now PROD
  - OJP v1.0 runs as `BETA` - https://tools.odpch.ch/beta-ojp-demo/search
  - update URLs

11.August 2025
- Updates deploy branch - [PR #267](https://github.com/openTdataCH/ojp-demo-app-src/pull/267)
  - use `ojp-demo-app` to deploy to https://opentdatach.github.io/ojp-demo-app

18.July 2025
- Updates TR Params - Updates Docs - [PR #266](https://github.com/openTdataCH/ojp-demo-app-src/pull/266)
  - adds `time_type` qs parameter that allow to set the TR urls for departures (default) or arrivals `?time_type=arr`
  - updates documentation for building locally
  - clean-up `docs` documents, updates general info

17.July 2025
- Improve 2-TR requests - [PR #265](https://github.com/openTdataCH/ojp-demo-app-src/pull/265)
  - patch the legTrack for all leg types and for continuous legs also the pathGuidance
  - do twice TR only for normal, public transport routes

16.July 2025
- Updates stage URLs - [PR #264](https://github.com/openTdataCH/ojp-demo-app-src/pull/264)
  - always show the stage URLs (also on PROD)
- Improves shared mobility legs - [PR #263](https://github.com/openTdataCH/ojp-demo-app-src/pull/263)
  - different color for SharedMobility
  - use LegProjection geo only if guidanceGeo is empty
  - catch more cases when drawing continuous legs
- TR Report Issue Popover - [PR #261](https://github.com/openTdataCH/ojp-demo-app-src/pull/261)
  - [Bug Erfassung über Demo-App Web #225](https://github.com/openTdataCH/ojp-sdk/issues/225)
- Improve situations - [PR #260](https://github.com/openTdataCH/ojp-demo-app-src/pull/260)
  - display situations on click
  - always open the situations links in new tab / window
- Improve Guidance - [Updates Guidance / Walk turn-by-turn #255](https://github.com/openTdataCH/ojp-demo-app-src/issues/255) - [PR #259](https://github.com/openTdataCH/ojp-demo-app-src/pull/259)
  - differentiate map line layers
    - all except walk / guidance - line by LegType color
    - guidance / walk - dotted layer by LegType color
  - display car / guidance paths in turn-by-turn directions table
- Two-step TripRequest - [TR - 2-steps requests #254](https://github.com/openTdataCH/ojp-demo-app-src/issues/254), [PR #258](https://github.com/openTdataCH/ojp-demo-app-src/pull/258)
  - do first TR with disabled LinkProjection. Render the trips then do another TR with LinkProjection enabled to render the route
  - improve beeline to always show in case LinkProjection or PathGuidance is not present
  - remove hacks that changes the geometry (patchTripLegEndpointCoords)
- Continous Deployment via Github Actions - [Update DemoApp URLs #256
](https://github.com/openTdataCH/ojp-demo-app-src/issues/256), [PR #257](https://github.com/openTdataCH/ojp-demo-app-src/pull/257)
  - promotes `github.io` URLs to use OJP 2.0 APIs
  - use Github workflow for PROD GithubPages deployment
  - store / use secrets in the Github repo


25.June 2025
- Display additional background maps - [PR #252](https://github.com/openTdataCH/ojp-demo-app-src/pull/252)
  - adds Swisstopo (Landeskarte, Luftbild), OSM background maps
  - enables the select in TR, SER, TIR views

24.June 2025
- Improves service display - [PR #249](https://github.com/openTdataCH/ojp-demo-app-src/pull/249)
  - adds better check for formatting service line name, catch cases when shortName doesnt need to be concatenated (i.e. 'IC IC1') - [EV is strangly named #178](https://github.com/openTdataCH/ojp-demo-app-src/issues/178)
  - unify formatting of the service name / color, use `JourneyService` model
  - unify `Funicular` / `Aerial` colors - [Harmonize map line / leg colors #248](https://github.com/openTdataCH/ojp-demo-app-src/issues/248)
  - fix TR url `trip_datetime` param propagation
- Links to train formation view - [PR #250](https://github.com/openTdataCH/ojp-demo-app-src/pull/250)
  - adds logic in JourneyService - [Link TrainFormation from GUI #247](https://github.com/openTdataCH/ojp-demo-app-src/issues/247)
  - displays link in TR, TIR views
- Adds TR request params WalkSpeed - [PR #251](https://github.com/openTdataCH/ojp-demo-app-src/pull/251)
  - adds TR request `WalkSpeed` param in advanced settings panel, with predefined values
  - adds `advanced` query string parameter, for `true`, `yes` values it will expand the advanced search settings pane

6.June 2025
- Unify OJP versions - [PR #245](https://github.com/openTdataCH/ojp-demo-app-src/pull/245)
  - adds logic to compute `OJP_VERSION`: `1.0` or `2.0`, based on user params, path and host. Default is `2.0`
  - use [ojp-sdk-legacy](https://www.npmjs.com/package/ojp-sdk-legacy) for OJP SDK and propagate the `OJP_VERSION`, `REQUESTOR_REF` when using it

4.June 2025
- TripInfoRequest - use new SDK - [PR #243](https://github.com/openTdataCH/ojp-demo-app-src/pull/243)
  - use `ojp-sdk-next` for TripInfoRequest
  - extracts `JourneyService`, `TripInfoResult`, `StopPointCall` logic from SDK
  - adds detailed route for TripInfoRequest map polyline
  - use `src/app/config/app-config.local.ts` for local developlment

15.May 2025
- TRR XML debug popover - [PR #233](https://github.com/openTdataCH/ojp-demo-app-src/pull/233)

14.May 2025
- Updates OJP-Fare - [PR #229](https://github.com/openTdataCH/ojp-demo-app-src/pull/229)
  - migrate to use OJP Fare APIs from [ojp-sdk-next](https://www.npmjs.com/package/ojp-sdk-next) package
- Patch TimeLeg Service attribute `BA` icon - [PR #230](https://github.com/openTdataCH/ojp-demo-app-src/pull/229)
  - the `A__BA` attribute is not in the [SBB Angular](https://angular-v14.app.sbb.ch/angular/icon-overview) lib
- Fix beta URLs - [PR #231](https://github.com/openTdataCH/ojp-demo-app-src/pull/231)
- Fix Occupancy (OJP 2.0) - [PR #232](https://github.com/openTdataCH/ojp-demo-app-src/pull/232)
  - catch cases when we have only 2nd class occupancy data

09.May 2025
- Display Occupancy Level - [Occupancy in OJP 2.0 #223](https://github.com/openTdataCH/ojp-demo-app-src/issues/223), [PR #253](https://github.com/openTdataCH/ojp-demo-app-src/pull/225)
- Display Situation InfoLink - [TR / Siri Situations - Display labels / hyperlinks #224](https://github.com/openTdataCH/ojp-demo-app-src/issues/224), [https://github.com/openTdataCH/ojp-demo-app-src/pull/226](https://github.com/openTdataCH/ojp-demo-app-src/pull/226)
- Fix SER Request in OJP v1 (SDK) - [Fix SER Request OJPv1 #162](https://github.com/openTdataCH/ojp-js/issues/162)
- Fix stage URLs - [PR #228](https://github.com/openTdataCH/ojp-demo-app-src/pull/228)

02.May 2025
- Catch `changeWithinVehicle` for Flügelzüge - [PR #222](https://github.com/openTdataCH/ojp-demo-app-src/pull/222)
  - catch TransferLeg `changeWithinVehicle` flag for OJP 2.0
  - refactor trip info to show information when the legs were merged

30.April 2025
- [Unify OJP 1.0 and 2.0 SDK / Update design / TRR Feature #220](https://github.com/openTdataCH/ojp-demo-app-src/pull/220)
  - unify OJP 1.0 and 2.0 SDK features - [Unify OJP 1.0 and 2.0 SDK code #155](https://github.com/openTdataCH/ojp-js/pull/155)
    - deprecates current version of `ojp-js` and use it under `OJP_Legacy` namespace
    - adds conditional code to distinguish features between OJP 1.0 and OJP 2.0
  - TRR for indvidual trips - [TRR PoC #207](https://github.com/openTdataCH/ojp-demo-app-src/issues/207)
    - use [ojp-sdk-next](https://www.npmjs.com/package/ojp-sdk-next) package for TRR API call
    - 1st version, full-replace of the trip with the new one
  - redesign webapp - [Redesign OJP DemoApp TR view #168](https://github.com/openTdataCH/ojp-demo-app-src/issues/168)
    - full-width, tablet-like design
    - map takes full height
    - scrollable content for trip leg results
    - responsive footer / header heights for small devices
  - toggle display of link projection for each leg - [TR GUI: display LinkProjection button toggle #214](https://github.com/openTdataCH/ojp-demo-app-src/issues/214)
    - allow zoom to leg / endpoints and intermediary stops - [OJP DemoApp: Harmonize trip leg click handlers #219](https://github.com/openTdataCH/ojp-demo-app-src/issues/219)
  - [remove EFA-11 #216](https://github.com/openTdataCH/ojp-demo-app-src/issues/216)

2.April 2025
- set OJP `UseRealtimeDataEnumeration` in GUI - [PR #213](https://github.com/openTdataCH/ojp-demo-app-src/pull/213)
  - only in OJP v2.0
  - [Selection for UseRealtimeData in OJP 2.0 #209](https://github.com/openTdataCH/ojp-demo-app-src/issues/209)
- updates service attributes - [PR #212](https://github.com/openTdataCH/ojp-demo-app-src/pull/212)
  - [TR: catch attributes that are not standard #210](https://github.com/openTdataCH/ojp-demo-app-src/issues/210)
- updates OJP requests - [PR #211](https://github.com/openTdataCH/ojp-demo-app-src/pull/211)
  - disable OJP request flags for OJP v1.0 calls
- use latest OJP SDK package - `ojp-sdk-v1`, version `0.17.3`

14.March 2025
- adds fixes for OJP-SI - [PR #205](https://github.com/openTdataCH/ojp-demo-app-src/pull/205)
- avoid double `--` for delays - [PR #206](https://github.com/openTdataCH/ojp-demo-app-src/pull/206)
- use latest OJP SDK

3.March 2025
- updates Fares API - [PR #199](https://github.com/openTdataCH/ojp-demo-app-src/pull/199)
- adds OJP-SI support - [PR #202](https://github.com/openTdataCH/ojp-demo-app-src/pull/202)
- adds EFA11 DEV stage - [PR #203](https://github.com/openTdataCH/ojp-demo-app-src/pull/203)
- use latest OJP SDK

15.December 2024
- Updates NOVA fares - [PR #194](https://github.com/openTdataCH/ojp-demo-app-src/pull/194)
- use latest OJP SDK

10.December 2024
- Refactor geo bindings - [PR #191](https://github.com/openTdataCH/ojp-demo-app-src/pull/191)
  - use latest version of OJP SDK
  - extract mapbox-gl types form SDK into the GUI
  - extract GeoJSON creation and map related config from SDK
- Improve TripRequest params - [PR #192](https://github.com/openTdataCH/ojp-demo-app-src/pull/192)
  - updates example [URLs](https://github.com/openTdataCH/ojp-demo-app-src/blob/main/docs/URLs.md)
  - show multi-modal dropdown / params only to OJP v2
  - reset the `NumberOfResults` params when switching to/from `car` transport mode  

27.November 2024
- Improve TripRequest + TripInfoRequest - [PR #186](https://github.com/openTdataCH/ojp-demo-app-src/pull/186)
  - show platform assistance in the TripInfoRequest page
  - handle `A__GF` attribute - [Show "Grossraumprofil" #180](https://github.com/openTdataCH/ojp-demo-app-src/issues/180)
  - handle `ATZ` train icons
  - adapt logic for showing additional restrictions, always display it for non-`monomodal` modes
- adds DEV features - [PR #188](https://github.com/openTdataCH/ojp-demo-app-src/pull/188)
- use latest OJP SDK

22.November 2024
- SER/TIR: Updates StationBoard / TripInfo - [PR #182](https://github.com/openTdataCH/ojp-demo-app-src/pull/184)
  - SER: display service info and links to TIR popover - [Link from SER page to TIR page #171](https://github.com/openTdataCH/ojp-demo-app-src/issues/171)
  - SER: adds test URLs in station board (dev)
  - SER: display station header text
  - TIR: allow to choose TR endpoints for testing journeys
  - TR: display trip header text
  - TR: propagate service day ref - [Use the selected date when calling popovers for TIR in JourneysTab #176](https://github.com/openTdataCH/ojp-demo-app-src/issues/176)
  - fixes dev.simo.si URL (dev)
- TR: adds GUI filter for public transport modes - [PR #182](https://github.com/openTdataCH/ojp-demo-app-src/pull/182)
  - [Adds mean of transport (bus, boat, etc.) option in the TR #170](https://github.com/openTdataCH/ojp-demo-app-src/issues/170)
- TR:update GUI for NumberOfResults - [PR #183](https://github.com/openTdataCH/ojp-demo-app-src/pull/183)

29.October 2024
- updates platform assistance [PR #172](https://github.com/openTdataCH/ojp-demo-app-src/pull/172)
  - [New BehiG Info Icon #169](https://github.com/openTdataCH/ojp-demo-app-src/issues/169)
- display `TopographicPlace` as map layer [PR #173](https://github.com/openTdataCH/ojp-demo-app-src/pull/173)
  - [New Element "Topographic place" in "Toggle Map Layers" list #92](https://github.com/openTdataCH/ojp-demo-app-src/issues/92)
- adds new DEV server [PR #174](https://github.com/openTdataCH/ojp-demo-app-src/pull/174)
  - [New Instance for Beta #165](https://github.com/openTdataCH/ojp-demo-app-src/issues/165)
- adds `Cancelled`, `Deviation` and `Unplanned` flags in Station Board [PR #175](https://github.com/openTdataCH/ojp-demo-app-src/pull/175)
  - [mark cancelled journey in the station board #94](https://github.com/openTdataCH/ojp-demo-app-src/issues/94)
- use latest OJP SDK

07.October 2024
- Improve Trips [PR #166](https://github.com/openTdataCH/ojp-demo-app-src/pull/166)
  - allow additional trip restrictions to be turned on/off individually - [Changing the Monomodal Walk #114](https://github.com/openTdataCH/ojp-demo-app-src/issues/114)
  - updates `DebugXML` popover 
    - allow copy to clipboard - [copy to clipboard for request and response #123](https://github.com/openTdataCH/ojp-demo-app-src/issues/123)
    - strip `LinkProjection` in XML response 
    - harmonize across Journey Search / Station Board /  Trip Info pages
  - adds via dwell time - [Implement Via DwellTime #164](https://github.com/openTdataCH/ojp-demo-app-src/issues/164)
  - discard NOVA products that are not 1st or 2nd class - see [ojp-nova#49](https://github.com/openTdataCH/ojp-nova/issues/49#issuecomment-2393912586)
  - bug fixes
    - fix pagination number of results param
    - fix showing trips with situations missing `Description`
  - use latest OJP SDK

17.September 2024
- Improve Trips [PR #161](https://github.com/openTdataCH/ojp-demo-app-src/pull/161)
  - use OJP `Via` for journeys - [Implement VIA in OJP (GUI and SDK) #151](https://github.com/openTdataCH/ojp-demo-app-src/issues/151)
  - display TimedLeg with status cancelled / deviation / unplanned and `notServiced` stops
  - use `NumberOfResults` only for public transport requests
  - display station board situations for `Service`
  - add reset datetime control
  - use latest OJP SDK

28.August 2024
- Display OJP fares [PR #158](https://github.com/openTdataCH/ojp-demo-app-src/pull/158)
  - display fares using `OJP.NovaFareParser`
- Localization support [PR #157](https://github.com/openTdataCH/ojp-demo-app-src/pull/157)
  - use `0.11.1` version of [ojp-js](https://github.com/openTdataCH/ojp-js) SDK
  - adds support for language in which the OJP API will return the results, default is the browser locale otherwise can be set via the `lang` query param - see [Application URLs](https://github.com/openTdataCH/ojp-demo-app-src/blob/main/docs/URLs.md)

27.August 2024
- Updates situations/traffic/real-time info [PR #155](https://github.com/openTdataCH/ojp-demo-app-src/pull/155)
  - use `0.10.1` version of [ojp-js](https://github.com/openTdataCH/ojp-js) SDK
  - allow to display SIRI-SX situations with multiple descriptions
  - adds support for trips with `Cancelled`, `Infeasable` Trip status
  - adds support for `NotServicedStopa property for TimedLeg stops
  - move the logic for `StationBoardModel` from the SDK into the GUI

26.August 2024
- display service trip info in a popover / standalone tab - [PR #154](https://github.com/openTdataCH/ojp-demo-app-src/pull/154)
- paginate results, display prev / next connections - [PR #153](https://github.com/openTdataCH/ojp-demo-app-src/pull/153) 
- display heading text - [Display Service DestinationText #146](https://github.com/openTdataCH/ojp-demo-app-src/issues/146), [PR #153](https://github.com/openTdataCH/ojp-demo-app-src/pull/153) 
- use `0.9.36` version of [OJP JS](https://github.com/openTdataCH/ojp-js) SDK

02.July 2024
- use `0.9.35` version of [OJP JS](https://github.com/openTdataCH/ojp-js) SDK
- allow trip legs to be merged in case of `remainInVehicle` leg type - [remainInVehicle as symbol #125](https://github.com/openTdataCH/ojp-demo-app-src/issues/125)
- improve trips rendering - [PR #144](https://github.com/openTdataCH/ojp-demo-app-src/pull/144)
- fix shared mobility POI layers - [PR #142](https://github.com/openTdataCH/ojp-demo-app-src/pull/142)
- adds car-ferry support - [PR #143](https://github.com/openTdataCH/ojp-demo-app-src/pull/143)

03.June 2024
- restore `self-drive-car` for monomodal own car searches - [Fix TR params #141](https://github.com/openTdataCH/ojp-demo-app-src/pull/141)

17.May 2024
- use `0.9.33` version of [OJP JS](https://github.com/openTdataCH/ojp-js) SDK
- adapt the LIR requests for the new API - [Fix restriction types #136](https://github.com/openTdataCH/ojp-demo-app-src/pull/136)
- adds support for car shuttle train (Autoverladezug) - [Feature: Car shuttle train #137](https://github.com/openTdataCH/ojp-demo-app-src/pull/137)
- adds support for loading TR Response XML from external gists - [Load TripRequest XML from a Github gist #138](https://github.com/openTdataCH/ojp-demo-app-src/pull/138)
- fix StationBoard StopEvent XML mocks - [Fix StopEvent XML mocks #139](https://github.com/openTdataCH/ojp-demo-app-src/pull/139)

24.March 2024
- use `0.9.32` version of [OJP JS](https://github.com/openTdataCH/ojp-js) SDK
- display `JourneyService` attributes - [Fix POI shared mobility #135](https://github.com/openTdataCH/ojp-demo-app-src/pull/135)

10.March 2024
- use `0.9.31` version of [OJP JS](https://github.com/openTdataCH/ojp-js) SDK
- fix for shared mobility informtaion for POIs - [Fix POI shared mobility #133](https://github.com/openTdataCH/ojp-demo-app-src/pull/133)

02.March 2024
- use `0.9.29` version of [OJP JS](https://github.com/openTdataCH/ojp-js) SDK
- adds support for `dep`/`arr` boarding type for journey searches - [PR #132](https://github.com/openTdataCH/ojp-demo-app-src/pull/132)

16.February 2024
- use `0.9.25` version of [OJP JS](https://github.com/openTdataCH/ojp-js) SDK
- use new SDK constructs for request / response - [PR #129](https://github.com/openTdataCH/ojp-demo-app-src/pull/129)
- display platform assistance - [PR #130](https://github.com/openTdataCH/ojp-demo-app-src/pull/130)

15.January 2024
- use latest [OJP JS](https://github.com/openTdataCH/ojp-js) SDK version
- use SDK SAX parser - [PR #127](https://github.com/openTdataCH/ojp-demo-app-src/pull/127)

09.January 2024
- use latest [OJP JS](https://github.com/openTdataCH/ojp-js) SDK version
- display also trips without `ojp:Trip/ojp:Distance`, compute it from individual legs via `TrackSection` - [PR #126](https://github.com/openTdataCH/ojp-demo-app-src/pull/126)

12.November 2023
- add `NumberOfResults`support `LA Beta` stage - [NumberOfResultsAfter not valid without NumberOfResultsBefore #108](https://github.com/openTdataCH/ojp-demo-app-src/issues/108#issuecomment-1737492842), [PR #119](https://github.com/openTdataCH/ojp-demo-app-src/pull/119)

28.October 2023
- use latest [OJP JS](https://github.com/openTdataCH/ojp-js) version
- fix handling of coordinates in permalinks - [PR #118](https://github.com/openTdataCH/ojp-demo-app-src/pull/118)

15.October 2023
- use latest [OJP JS](https://github.com/openTdataCH/ojp-js) version
- add [SIRI-SX](https://opentransportdata.swiss/en/siri-sx/) messages in station board - [displaying situations on the station board #7](https://github.com/openTdataCH/ojp-demo-app/issues/7), [PR #117](https://github.com/openTdataCH/ojp-demo-app-src/pull/117)

08.October 2023
- use latest [OJP JS](https://github.com/openTdataCH/ojp-js) version
- implement embed popovers for [#45 - Embed OJP Demo in other websites](https://github.com/openTdataCH/ojp-demo-app-src/issues/45), [PR #115](https://github.com/openTdataCH/ojp-demo-app-src/pull/115)
- display more POI layers [adapt POI categories #5](https://github.com/openTdataCH/ojp-demo-app/issues/5), [PR #116](https://github.com/openTdataCH/ojp-demo-app-src/pull/116)

10.September 2023
- use latest [OJP JS](https://github.com/openTdataCH/ojp-js) version
- add [SIRI-SX](https://opentransportdata.swiss/en/siri-sx/) messages support - [displaying events and incidents #3](https://github.com/openTdataCH/ojp-demo-app/issues/3), [PR #113](https://github.com/openTdataCH/ojp-demo-app-src/pull/113)

04.September 2023
- use latest [OJP JS](https://github.com/openTdataCH/ojp-js) version
- adds limousine mode support - [PR #112](https://github.com/openTdataCH/ojp-demo-app-src/pull/112), [OJP demo app extension #87](https://github.com/openTdataCH/ojp-demo-app-src/issues/87)
- removes `own car` when using `Mode at Start` - [Mode not correct in request #109](https://github.com/openTdataCH/ojp-demo-app-src/issues/109)

20.August 2023
- update OJP API stages / keys - see [#107 - Change OJP URLs and add new Tyk-Keys](https://github.com/openTdataCH/ojp-demo-app-src/issues/107)

02.July 2023
- use latest [OJP JS](https://github.com/openTdataCH/ojp-js) version
  - `NumberOfResultsAfter` is now default in the OJP.TripRequest calls
  - use `PrivateModeFilter` for the OJP APIs calls - see [#2 - Routing with station board for car transport service](https://github.com/openTdataCH/ojp-demo-app/issues/2)
- allow Station Board to debug `OJP.StopEventRequest` request + response API calls - see [#2 - Routing with station board for car transport service](https://github.com/openTdataCH/ojp-demo-app/issues/2)
- adds `embed/search` and `embed/board` paths for [#45 - Embed OJP Demo in other websites](https://github.com/openTdataCH/ojp-demo-app-src/issues/45)
- display correct real-time information - see [#93 - Change display time in case of delay](https://github.com/openTdataCH/ojp-demo-app-src/issues/93) + display adjusted platform, if changed
- optimize app build size (remove mocks from the deploy bundle)

23.May 2023
- use latest [OJP JS](https://github.com/openTdataCH/ojp-js) version
  - `ojp:DepArrTime` param is back

21.May 2023
- use latest [OJP JS](https://github.com/openTdataCH/ojp-js) version
- adjust display times - [#93 Change display time in case of delay](https://github.com/openTdataCH/ojp-demo-app-src/issues/93)
- display `Nextbike` shared mobility POIs
- bring back removed travel modes - [#99 Missing e-Scooter Mode](https://github.com/openTdataCH/ojp-demo-app-src/issues/99)
- enable taxi travel mode - [#87 OJP demo app extension](https://github.com/openTdataCH/ojp-demo-app-src/issues/87)

07.April 2023
- use latest [OJP JS](https://github.com/openTdataCH/ojp-js) version
- cleanup external libs inclusion

19.March 2023
- use latest [OJP JS](https://github.com/openTdataCH/ojp-js) version
- improve mono-/multi- modal trip request parameters - [PR #95](https://github.com/openTdataCH/ojp-demo-app-src/pull/95), [NumberOfResult should not be 0 #81](https://github.com/openTdataCH/ojp-demo-app-src/issues/81)
- improve map layers - [PR #96](https://github.com/openTdataCH/ojp-demo-app-src/pull/96), [Number of Bikes at Bikestations #88](https://github.com/openTdataCH/ojp-demo-app-src/issues/88)
  - add customized popups for shared mobility POI layers
  - show number of shared mobility vehicles in the popup / map
- group the autocomplete `Location` results by: stops, POIs, TopographicPlaces, Addresses - [PR #97](https://github.com/openTdataCH/ojp-demo-app-src/pull/97), [Distinguish POI and StopPoint #74](https://github.com/openTdataCH/ojp-demo-app-src/issues/74)
- filter autocomplete to show only stops in StationBoard tab - [PR #98](https://github.com/openTdataCH/ojp-demo-app-src/pull/98)

19.February 2023
- display relevant info for charging stations - [PR #89](https://github.com/openTdataCH/ojp-demo-app-src/pull/89), [Showing multiple Charging Points of One Charging Station #68](https://github.com/openTdataCH/ojp-demo-app-src/issues/68)
- display taxi and booking arrangements - [PR #90](https://github.com/openTdataCH/ojp-demo-app-src/pull/90), [OJP demo app extension #87](https://github.com/openTdataCH/ojp-demo-app-src/issues/87)
- extends the SDK for more OnDemand bus modes - [OJP SDK - PR #10](https://github.com/openTdataCH/ojp-js/pull/10)

22.January 2023
- adds fix for LA Beta stage to handle StopPlaceRefs from query string
- adds support for TopographicPlace in OJP.Location - see OJP SDK [#7](https://github.com/openTdataCH/ojp-js/pull/7)
- uses latest version of OJP SDK - see OJP SDK [CHANGELOG](https://github.com/openTdataCH/ojp-js/blob/main/CHANGELOG.md)

14.January 2023
- fix to use the stage from query string - [#PR 84](https://github.com/openTdataCH/ojp-demo-app-src/pull/84)

18.December 2022
- Use new API stage - [#PR 78](https://github.com/openTdataCH/ojp-demo-app-src/pull/78), [Demo-App add INT as system to select #72](https://github.com/openTdataCH/ojp-demo-app-src/issues/72)
- Adds debug XML for station board - [#PR 79](https://github.com/openTdataCH/ojp-demo-app-src/pull/79), [Stationboard could use some extensions #67](https://github.com/openTdataCH/ojp-demo-app-src/issues/67)
- Adds switch for search endpoints - [#PR 80](https://github.com/openTdataCH/ojp-demo-app-src/pull/79), [Switch Origin<>Destination #48](https://github.com/openTdataCH/ojp-demo-app-src/issues/48)

27.November 2022
- Use OJP SDK - [#PR 75](https://github.com/openTdataCH/ojp-demo-app-src/pull/75), [Create OJP SDK package #46](https://github.com/openTdataCH/ojp-demo-app-src/issues/46)
- Harmonize Mobility Text - [#PR 76](https://github.com/openTdataCH/ojp-demo-app-src/pull/76), [Wrong text for mobility description #71](https://github.com/openTdataCH/ojp-demo-app-src/issues/71)

13.November 2022
- Fix monomodal cycle/walk requests - [#PR 73](https://github.com/openTdataCH/ojp-demo-app-src/pull/73), [Correct Request for cycling path #64](https://github.com/openTdataCH/ojp-demo-app-src/issues/64)

06.November 2022
- Quick fixes - [#PR 69](https://github.com/openTdataCH/ojp-demo-app-src/pull/69)
    - align date/time controls in journey search tab
    - fix errors shown in the case of amenity POIs which dont have subCategory
- Station Board Controls - [#PR 70](https://github.com/openTdataCH/ojp-demo-app-src/pull/70)
    - OJP SDK StopEvent - adds helpers for delay info, add support for datetime (see below)
    - adds control for custom station board date / time - [#65 Date and Time picker for "Station Board"](https://github.com/openTdataCH/ojp-demo-app-src/issues/65)
    - adds control for arrivals / departures - [#66 New radio button for departures/arrivals switch at StationBoard](https://github.com/openTdataCH/ojp-demo-app-src/issues/66)

09.October 2022
- Updated Docs - see [#PR 63](https://github.com/openTdataCH/ojp-demo-app-src/pull/63)

02.October 2022
- Map POIs feature - see [#57](https://github.com/openTdataCH/ojp-demo-app-src/issues/57), [#PR 61](https://github.com/openTdataCH/ojp-demo-app-src/pull/61)
    - moved the map layers legend on top-right of the map
    - adds custom POI icons based on category/subcategory
    - enable multiple POI categories via `LocationInformationRequest` requests
- Improve `OJP:TripRequest` requests for monomodal journeys - [#PR 62](https://github.com/openTdataCH/ojp-demo-app-src/pull/62)
    - Use `<ojp:NumberOfResults>0</ojp:NumberOfResults>` when monomodal and custom modes are enabled

18.September 2022
- Station Board Tab - see [#49](https://github.com/openTdataCH/ojp-demo-app-src/issues/49), [#PR 60](https://github.com/openTdataCH/ojp-demo-app-src/pull/60)
    - adds new component `StationBoardComponent`, mounted as separate `SbbTab` on route `/board`
    - the user can enter a station for lookup 
    - or supply a StopRef as `stop_id` GET parameter i.e. `/board?stop_id=8503000`
    - or pick a station from the map

03.September 2022
- Fixes for TEST LA stage - see [#PR 59](https://github.com/openTdataCH/ojp-demo-app-src/pull/59)
    - limit TripRequest number of results to 1
    - reload endpoints stop IDs when changing the app stage

27.August 2022
- Adds full support for mono- / multi- modal journeys - see [#51](https://github.com/openTdataCH/ojp-demo-app-src/issues/51), [#PR 58](https://github.com/openTdataCH/ojp-demo-app-src/pull/58)

19.August 2022
- Angular v14 update + [SBB Angular v14](https://angular.app.sbb.ch/) update

20.July 2022
- OJP SDK
    - adds fallback for constructing a `StopPlace` also from a `StopPoint` node
    - adds support for origin / destination of the `JourneyService`
    - adds actual platform (when available) to `StopPoint`
- refactor map app layers definition, add 'Charging Stations' and Shared (Cars, Bycicles and Scooters) layers: [#51](https://github.com/openTdataCH/ojp-demo-app-src/issues/51), [#52](https://github.com/openTdataCH/ojp-demo-app-src/issues/52), [#53](https://github.com/openTdataCH/ojp-demo-app-src/issues/53).

26.June 2022
- Add support for additional public transport pictograms - see [#47 Add all PtMode of Transport (except air)](https://github.com/openTdataCH/ojp-demo-app-src/issues/47).
- OJP SDK: add `StopEvent` and `StopEventRequest` to build `OJPStopEventRequest` requests - see [#49 - SDK to include StopEventRequest](https://github.com/openTdataCH/ojp-demo-app-src/issues/49)

05.May 2022
- Fix for the initial stops lookup, for `PlaceRef` stop_ids (an empty) `LocationName` is required
- TEST LA stop labels are trimmed if stopRef is too long (check in Innsbruck area)

13.Mar 2022
- Added support to automatic perform the search via `do_search` query param
- Split the results / map for `-md` and smaller screens

27.Feb 2022
- Updates documentation - [./docs](https://github.com/openTdataCH/ojp-demo-app-src/tree/main/docs)
- Updates OJP API key
- Fix the bug which prevented the via point to be added after selecting on the map

31.Jan 2022
- Updates TEST, TEST LA servers with CORS support
- Remove TEST LA hacks - use stop IDs from LocationInformationRequest lookup for TripRequest queries

25.Jan 2022
- Updates TEST server

30.Aug 2021
- Adds planned platform in the SDK, display it in timed legs, when available. See [#15 - Enrich Leg Component](https://github.com/openTdataCH/ojp-demo-app-src/issues/15)

29.Aug 2021
- Display estimated times, including delays, when available. See [#15 - Enrich Leg Component](https://github.com/openTdataCH/ojp-demo-app-src/issues/15)

27.Aug 2021
- Format legs. See [#15 - Enrich Leg Component](https://github.com/openTdataCH/ojp-demo-app-src/issues/15)
- Make endpoints clickable and center the location on map

24.Aug 2021
- Use a proxy server for TEST-LA requests. See [#8 - Add new stage: TEST LA](https://github.com/openTdataCH/ojp-demo-app-src/issues/8)
- If TEST-LA use PROD type-ahead station lookups otherwise the iinternational stops (i.e. Feldkirch) don't work as expected.
- Prevent cases when multimodal journeys fail to show because there are no trips to match the monomodal section. 

13.Aug 2021
- Add support for TEST-LA stopRef IDs `OJP:STOP:SBB:8503000|Zurich HB@MRCV:950692:5995977`. See [#8 - Add new stage: TEST LA](https://github.com/openTdataCH/ojp-demo-app-src/issues/8)

06.Aug 2021
- Fix showing 'non-stop' for 'direct' trips. See [#19 - Fix non-stop in trips information - 0 changes](https://github.com/openTdataCH/ojp-demo-app-src/issues/19)
- Fix 3rd party components vulnerabilitie issue. See [#18 - Fix Github vulnerabilities report](https://github.com/openTdataCH/ojp-demo-app-src/issues/18)
- Add links to Github, opentransportdata.swiss. See [#20 - Add links in header](https://github.com/openTdataCH/ojp-demo-app-src/issues/20)

04.Aug 2021
- Display an error message when theer are TripRequest server/XML errors. See [#16 - Handle server issues](https://github.com/openTdataCH/ojp-demo-app-src/issues/16)
- Handle 0-results. See [#17 - Handle 0-results](https://github.com/openTdataCH/ojp-demo-app-src/issues/17)

30.Jul 2021
- Adds TEST LA(Linking Alps) stage. See [#8 - Add new stage: TEST LA](https://github.com/openTdataCH/ojp-demo-app-src/issues/8)
- Updates LocationInformationRequest with required parameters. See [#13 - LocationName is required in TripRequest](https://github.com/openTdataCH/ojp-demo-app-src/issues/13) + [#9 POI no longer visible](https://github.com/openTdataCH/ojp-demo-app-src/issues/9)

29.Jul 2021
- Updates TripRequest required parameters in SDK. See [#13 - LocationName is required in TripRequest](https://github.com/openTdataCH/ojp-demo-app-src/issues/13)
- Add support to user to enter custom TripRequest XML. See [#10 - Label different](https://github.com/openTdataCH/ojp-demo-app-src/issues/10).

27.Jul 2021
- Change custom XML wording. See [#10 - Label different](https://github.com/openTdataCH/ojp-demo-app-src/issues/10).

26.Jul 2021
- fix bug that markers weren't updated for custom TripRequest response XML. See [#7 - Being able to add a request in a window (copy/paste) and visualise the results like the rest](https://github.com/openTdataCH/ojp-demo-app-src/issues/7).

25.Jul 2021
- allow user to debug TripRequest response XML. See [#7 - Being able to add a request in a window (copy/paste) and visualise the results like the rest](https://github.com/openTdataCH/ojp-demo-app-src/issues/7). Sample response: [Meilen-Gurten](https://gist.github.com/vasile/b01deecdf8573cc7bbc8eca0bab37873).

21.Jul 2021
- display turn-by-turn transfer descriptions, when available. See [#5 - Turn Description for legs](https://github.com/openTdataCH/ojp-demo-app-src/issues/5). 

19.Jul 2021
- display additional information for trip header. The timed/transfer legs have also duration information. See [#4 - More information in the trip header](https://github.com/openTdataCH/ojp-demo-app-src/issues/4). 
- OJP SDK: unify legDuration for all TripLeg (not only Continous)

15.Jul 2021
- display request/response XML for map layers (LocationInformationRequest) and for each indvidual journey section. See [#3 - Copying Requests](https://github.com/openTdataCH/ojp-demo-app-src/issues/3) and [#2 POI for P&R and Donkey Rep obtained by Location Information Request](https://github.com/openTdataCH/ojp-demo-app-src/issues/2)

14.Jul 2021
- allow to change MOT also for no-via journeys - see [#1 - Transportmode Setting also, when there are no vias](https://github.com/openTdataCH/ojp-demo-app-src/issues/1)

07.Jul 2021
- user can center/zoom on VIA input elements
- remove guidance polylines
- use P+Rail and BicycleRental POI layers from OJP LocationInformationRequest

06.Jul 2021
- use LegTrack (detailed paths) also for OnDemandMode services
- display monomodal trips for walking, shared mobility (cycle) and self-drive car. See [URLs](./docs/URLs.md)
- when from/to are given the map will fit the bounds that includes the journey points (via included)
- fix Firefox issue, the application didn't work due to a XSLTProcessor issue - isolated and addressed the issue

05.Jul 2021
- allow the user to change from/to/via/MOT types/stage/date via query parameters
- permanent URLs for easy copy/paste of the journeys
- added [URLs](./docs/URLs.md) for URL query parameters documentation
- refactor the trip service params storage

30.Jun 2021
- patch leg locations with LegTrack end coordinates (when available)

29.Jun 2021
- via endpoints are draggable
- use LegTrack (detailed routes) only for Rail timed legs. Otherwise default to beeline (with intermediary points)

28.Jun 2021
- adds via markers (right click for coords or from stops/P+Rail/DonkeyRep popups)
- add support for multi-modal journeys - i.e. self-driving + OV
- disabled XML debug (will be re-introduced after journey/trip response refactor)

24.Jun 2021
- add P+Rail POI layer from https://www.sbb.ch/en/station-services/at-the-station/parking-station/park-and-rail.html
- add DonkeyRepublic POI layer from https://sharedmobility.ch/gbfs.json
- better handling of the click feature and prevent showing multiple popups

23.Jun 2021
- add support for OnDemand timed legs
- format leg leading texts (types, service numbers)
- GUI: separate search/results components
- add debug XML info dialogs and search duration result
- (dev) add mocks support (to check ondemand calls when test is down)

21.Jun 2021
- refactor map trip renderer, use config for colors, types
- new style for leg endpoints, detailed tracks and walking legs
- show TimedLeg intermediary points (stops)

18.Jun 2021
- add visual indicator for search

17.Jun 2021
- draw trip legs (beelines, endpoints and legTrack where available)
- changed the trip/legs result, add support to center the map for each leg
- draw also timedlegs when available

15.Jun 2021
- fix isse that different dates than now() were discareded

14.Jun 2021
- adds 'address' and 'poi' map app layers to display the LIR Location data
- adds a layers map legend control where we can control the layers visibility

13.Jun 2021
- quick map markers design
- user can right-click and use coords for from/to
- show public transport stops (above zoom level 13)
- snap to stops when dragging markers
- use stops for from/to when clicking

11.Jun 2021
- updates map controls (zoom, scale, debug coordinates)
- allow zoom/center the map on from/to input fields
- use stages config for API requests 
- adds GUI to change the stage (in search form for now)

10.Jun 2021
- introduce UserTripJourney to share the from/to locations between map and search components
- prefill the search with default locations
- markers are draggable - moving them enables latlng input support

09.Jun 2021
- adds OJP TripRequest, Trip and journey classes
- hooks OJP TripRequest API to the search form
- adds markers for the from/to Location
- renders basic results via SBB's SbbAccordionModule

03.Jun 2021
- adds search form with autocomplete for `from`, `to` form fields + date/time pickers
- hooks OJP LocationInformation request queries to the autocomplete fields
- adds dummy map, no connection with the search form

28.May 2021
- bootstrap Angular and [@sbb-esta/angular-business](https://angular.app.sbb.ch/business/introduction/getting-started) components
- basic layout and setup GH Pages deployment at https://github.com/openTdataCH/ojp-demo-app-src
