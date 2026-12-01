# Todos

<!-- next-id: 2 -->
## Inbox
## Item 1
1. [x] Electronic Legal Deposit print and deliver link - A link "Print & Deliver" should be showing beneath the Electronic Legal Deposit link and should only show when user is logged in. By default, it should use the ngrx state to replicate a similar link in additional to the existing link as much as possible and avoid use DOM manipulation only if necessary. It should watch the state in Delivery > entities > delivery > electronicServices in the ngrx store to trigger and add extra link to it. It should only be added on Electronic Legal Deposit (ELD) records, that is determined by in the ngrx store, selected record in Search entities which is selected. The current selected record can be determine by full-display > selectedRecordId. And in the selected record, the entitiy pnx > display > rights, if it starts with "Legal Deposit" and when its entities pnx > display > identifier has "eld.bodleian.ox.ac.uk", then it is an ELD records. Or if in the selected record, the entity pnx > display > type is equal to eld_article, it is an ELD record as well. And an extra link should be added. To add these link, at Delivery > selected entities > delivery > electronicServices. Add an additional entries like this:
       ```
       ```{
       adaptorid: 'ALMA_01',
	    serviceUrl: pndUrl + "?mms_id=" + mms_id + "&title=" + encodeURI(title) + "&author=" + encodeURI(author) + "&link=" + elDlink + "&jwt=" + jwt,
	    licenceExist: 'false',
	    packageName: 'Print & Deliver',
	    availiability: '',
	    publicNote: 'To order and receive printed copies of electronic Legal Deposit (eLD) content to your postal address',
	    hasAccess: false,
	    serviceType: 'ELECTRONIC',
	    registrationRequired: false,
	    numberOfFiles: 0,
	    cdlItemAvailable: false,
	    cdl: false,
	    ndeCdlSessionActive: false,
	    fromNetwork: false,
	    displayInEmbedViewer: true,
	    collapse: false,
	    displayExternalViewer: false,
	    shouldDisplayInDigitalViewer: false
		}
		pndUrl should be get from translation fulldisplay.constants.let mms_id from selected item entity > pnx > control > sourcerecordidtitle from selected item entity > pnx > display > title
		author from selected item entity > pnx > display > creator || ''; 
		and the author should strip out the $$Q and after bit jwt from the store, user > jwt
		
		The additional link should be placed within nde-view-it-card as an additonal div with class view-it-card-container, similar to the link before it.
		
		The success of it is verified by opening a full display of mms id 991010939019707026 and be able to see that additional link "Print & Deliver". It should spawn a dev server and check the URL that query mmsid like the following `/nde/fulldisplay?query=991010939019707026&tab=Everything&search_scope=MyInst_and_CI&lang=en&vid=44OXF_INST:SOLO_NDE&docid=alma991010939019707026&adaptor=Local Search Engine&context=L&isFrbr=false&isHighlightedRecord=false&state=`
		Use the test user login in .env and choose "Other users" if login is needed to verify.
		
		### Item 1 acceptance verification (2026-11-27)
		- Existing implementation `4ad188f` verified without service changes.
		- `npm.cmd run start:proxy`: proxy compiled and served the specified full-display record.
		- Authenticated Other users login from `.env`: exactly one Print & Deliver native card immediately after Electronic Legal Deposit. Checked configured destination, selected MMS/title, optional author, copied ELD service href, and JWT presence without logging tokens.
		- Host translation `fulldisplay.constants.pnd_url` is configured to `https://print-and-deliver.bodleian.ox.ac.uk/`.
		- Guest page, logout transition and fresh logged-out full display: Print & Deliver absent, original ELD card retained.
		- `npm.cmd test -- --watch=false --browsers=ChromeHeadless --reporters=progress --include=src/app/oxford/print-deliver/print-deliver.service.spec.ts`: six passed. Default HTML reporter fails before tests with `jasmine.QueryString is not a constructor`; progress reporter works.
		- `npm.cmd run build`: passed, including archive generation.
		- `node node_modules/@playwright/test/cli.js test tests/print-deliver.spec.ts`: passed against the running proxy, with `PLAYWRIGHT_BROWSERS_PATH` pointing to the installed user browser cache.
		- Closed with the configured `adapters/backlog-done.ps1 -Id 1`; `backlog-sync.ps1` reports item 1 done.

## Item 2
2. [x] At the browse search page, replace the existing title-icon-container with a set of text which help user understand how to use browse search. Here is an example html text were used.
```
<div id="browse-text"> <p>Select from the drop down menu to browse A-Z lists of names, titles or subjects. &nbsp;&nbsp;The browse lists cover the holdings of the majority of Libraries within the University of Oxford. However, they do not include the databases indexed in the Database A-Z list or research papers and theses indexed in the <a href="https://ora.ox.ac.uk/" target="_blank" class="md-primoExplore-theme">Oxford Research Archive (ORA)</a>. &nbsp;&nbsp;You can browse the <a href="https://libguides.bodleian.ox.ac.uk/az.php" target="_blank" class="md-primoExplore-theme">Databases A-Z</a> list and <a href="https://ora.ox.ac.uk/" target="_blank" class="md-primoExplore-theme">ORA</a> by visiting their dedicated search interfaces.</p> <p><a href="https://libguides.bodleian.ox.ac.uk/solo#coverage" class="md-primoExplore-theme">Learn more about SOLO's coverage.</a></p> <h3>Browsing tips</h3> <ul> <li>For the names browse, enter the name with the surname first, e.g. <i>Shakespeare, William</i>. This browse includes names of authors and names used as subjects. </li> <li>It is also possible to use the names browse to search for organisations, e.g. University of Oxford or e.g. Great Britain. Army.</li> <li>When browsing by title, omit any initial article (e.g. <i>Lord of the Rings</i> rather than <i>The Lord of the Rings</i>).</li> <li>Subjects may be browsed by a number of different subject vocabularies</li> <ul> <li><div style="font-weight:700">LCSH - Library of Congress Subject Headings</div></li> <li><div style="font-weight:700">FAST - Faceted Application of Subject Terminology</div></li> <li><div style="font-weight:700">MESH - US National Library of Medicine, Medical Subject Headings</div></li> </ul> <li>Browsing by <div style="font-weight:700;display:inline">LCSH</div> uses the index of official Library of Congress Subject Headings. These may not be the subject keywords you would expect (e.g. <i>motion picture</i> instead of <i>film</i>). The best way to find the correct subject heading for your topic of interest is to use the <i>one good item</i> method to check subject headings assigned to an item that you already know is relevant. <a href="https://libguides.bodleian.ox.ac.uk/solo/search#Tips" class="md-primoExplore-theme">Learn more about subject searching in SOLO.</a></li> <li>You may need to check multiple entries in the index list to find all the records associated with an item,author or subject, as there may be alternative entries or subheadings. </li> </ul> </div>
```
The success of it is verified by opening the default browse page (/nde/browse?vid=44OXF_INST:SOLO_NDE&lang=en) and see the browse text without the title-icon-container. But when putting on a search with a dummy query e.g. URL with /nde/browse?browseQuery=harry&browseScope=author&offset=0&fn=BrowseSearch&vid=44OXF_INST:SOLO_NDE&lang=en, the browse text should be hidden, going back to the default browse page and it should display again.

### Item 2 acceptance verification (2026-12-01)
- Implemented and fast-forwarded into main as `87f276b` (`feat(browse): replace landing placeholder with search guidance`). Preserved the unrelated AGENTS.md edit unchanged (hash verified).
- Native `nde-browse-home-page` hook replaces title-icon-container with the supplied guidance. The host browse-search NgRX lifecycle controls visibility; no DOM watcher or duplicate store state is required.
- `yarn start:proxy --host 127.0.0.1`: compiled and served the real host through the local proxy.
- `PLAYWRIGHT_BROWSERS_PATH=C:/Users/bodl3227/AppData/Local/ms-playwright yarn playwright test tests/browse-help.spec.ts`: 1 passed (24.5s). Default browse guidance present, placeholder absent; submitting harry in Names hides help and displays results; browser Back restores help exactly once; exact supplied harry author query URL hides help; default URL restores it. Mobile 390px viewport has no horizontal overflow.
- `yarn build`: passed, including packaged customization ZIP. `git diff HEAD^ HEAD --check`: passed.
- Noodle merge helper refused the unrelated dirty AGENTS.md; a safe `git merge --ff-only 87f276b` integrated the commit without stashing or changing user work.
- Completion recorded through configured backlog-done.ps1 adapter after acceptance and integration; backlog-sync.ps1 confirms item 2 done.

## Item 3
3. [x] Make change to SOLO account, Scan & Deliver request should not have a Pick-up location. It should be removed from display. Here is an example of ngrx store: 
```
requestsList: [
    {
      itemType: 'request',
      type: 'photocopies',
      requestType: 'photocopies',
      title: 'Harry / John Perreault',
      status: 'In Process',
      isCancelable: true,
      firstLine: 'Harry / John Perreault',
      secondLine: ' In Process',
      thirdLine: 'Perreault, John, 1937-2015.',
      fourthLine: 'CSF Scanning Room',
    },
    {
    }]
```
A watcher may be needed to ensure it get triggered. Note the type = photocopies which indicate a Scan & Deliver request and the fourthLine should be removed because it is where the Pick up location is. In the interface, if we saw in the Scan & Deliver in the second-line`<div _ngcontent-ng-c1257798189="" ndetooltipifoverflow="" class="second-line ng-star-inserted"><!----><span _ngcontent-ng-c1257798189="">Scan &amp; Deliver. In Process</span></div>`, the line with Pick up: should be not be here `<span _ngcontent-ng-c1257798189="" ndetooltipifoverflow="" class="fourth-line ng-star-inserted">Pick up: CSF Scanning Room</span>`. The same thing should happens for overview page `/nde/account/overview?vid=44OXF_INST:SOLO_NDE&lang=en` and request page `/nde/account/requests?vid=44OXF_INST:SOLO_NDE&lang=en` although the position and line may not be the same. Verify the change by visiting both overview and request page and saw the Pick Up: line removed for Scan & Deliver. Use the test user login in .env and choose "Other users" and login is needed to verify.

## Item 4
4. [x] Under the fine page in myAccount, `/nde/account/fines?vid=44OXF_INST:SOLO_NDE&lang=en`, there should be a message after the nde-account-section-results and the message should be a information message with an info icon and message `If you have a fine or lost book charge from one of the Bodleian Libraries please refer to your emailed invoice for how to pay this.  
       If you owe money to your college library or other library please contact them for how to pay.`. 
       Use the test user login in .env and choose "Other users" and login is needed to verify.

## Item 5
5. [x] In some libguides record, defined by ngrx store Search > entities > pnx > display > source = LIBGUIDES_DB, there is a case insensitive match in description (earch > entities > pnx > display > description) of the phases "online access from a device outside the University network or via eduroam", it should add an additional edelivery link using the description after "please follow " and the link should be checked to be a URL to the end of sentance. For example the following array should give a edelivery link as https://plus.lexis.com/uk/xhome?federationidp=RXVSX459307 and the packageName as 'Online access from a device outside the university network or via eduroam' :
       ```
       description: [
              'For online access from a device outside the University network or via eduroam, please follow https://plus.lexis.com/uk/xhome?federationidp=RXVSX459307',
              '<strong>Alternative names:</strong>Lexis ; LexisLibrary ; Lexis Library ; Lexis International<br />\n<p>Lexis+ includes extensive primary and secondary legal materials from the UK, EU, USA and many other jurisdictions. It is the only online source for the full text of the All England Law Reports and Halsbury’s Laws. International content can be accessed by following the “International” link on the home page. UK legal news and newspapers are also included.</p>',
              'Full text'
            ]
	    ```
	    The completion could be verified by going to an example record and be able to see the additional link under View Online Full text availability: `/nde/fulldisplay?query=991025213928007026&tab=Everything&search_scope=MyInst_and_CI&lang=en&vid=44OXF_INST:SOLO_NDE&docid=alma991025213928007026&adaptor=Local Search Engine&context=L&isFrbr=false&isHighlightedRecord=false&state=`

## Item 6
6. [x] Bound-width record, defined by in ngrx store, locationData > sub-location-code = BOUND, the "Available" message next to the location should be removed. The completion could be verified by going to sample record `/nde/fulldisplay?query=990133435610107026&tab=Everything&search_scope=MyInst_and_CI&lang=en&vid=44OXF_INST:SOLO_NDE&docid=alma990133435610107026&adaptor=Local Search Engine&context=L&isFrbr=false&isHighlightedRecord=false&state=` and the "Available" message should not appear after opening "Weston Library" under Locations.

## Item 7
7. [x] Any item holding with libraryCode = GOOGL should be hidden. In NgRX store, under Delivery > entities > current mms id > delivery > holding, if any of the item has libraryCode = GOOGL, it should be removed. And the interface  should no longer seeing any "Google Resources" under Locations. Verify by visiting page `/nde/fulldisplay?query=991027151884407026&tab=Everything&search_scope=MyInst_and_CI&lang=en&vid=44OXF_INST:SOLO_NDE&docid=alma991027151884407026&adaptor=Local Search Engine&context=L&isFrbr=false&isHighlightedRecord=false&state=` and should not see "Google Resources" under Locations
       
## Item 8
7. [ ] Review the existing mechanism of customization of the existing services and component. Look for a way to improve and refractor, minimize the impact on slowing down the browser. The new changes should not change the existing interface and should focus on overall architectural change. [[plans/07-customization-architecture/overview]]
