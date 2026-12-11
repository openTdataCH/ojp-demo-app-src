import { Component, Inject, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { SBB_DIALOG_DATA } from '@sbb-esta/angular/dialog';

import * as OJP from 'ojp-sdk';

import { HTTP_Service } from '../services/http.service';
import { UserTripService } from '../services/user-trip.service';
import type { CreateIssueBody } from '../types/_all';
import { FLAG_NEW_ISSUE_FLOW, OJP_VERSION } from '../../config/constants';

@Component({
  selector: 'report-issue',
  templateUrl: './report-issue.component.html',
})
export class ReportIssueComponent {
  public readonly useNewIssueFlow = FLAG_NEW_ISSUE_FLOW;
  public readonly issueTitle: string;
  public isLoading = false;
  public errorMessage: string | null = null;
  public gistLinks: { request: string; response: string } | null = null;

  public readonly issueProjects = [
    { key: 'ojp2_backend_issues', caption: 'OJP 2.0 Backend Issues' },
    { key: 'ojp_siri_sx_current', caption: 'OJP DemoApp' },
  ];
  public readonly issueForm = inject(FormBuilder).nonNullable.group({
    issueReporter: ['', Validators.required],
    issueTitle: ['', Validators.required],
    issueDescription: ['', Validators.required],
    projectId: ['ojp2_backend_issues'],
  });
  public issueURL: string | null = null;

  public metadataRows: string[];

  constructor(
    private httpService: HTTP_Service,
    private userTripService: UserTripService,
    @Inject(SBB_DIALOG_DATA) private requestInfo: OJP.RequestInfo | null,
  ) {
    let issueTitle = '[TR issue] ';
    if (this.useNewIssueFlow) {
      issueTitle = '[TR] ';
    }
    if (OJP_VERSION === '1.0') {
      issueTitle = '[OJP v1.0]' + issueTitle;
    }
    this.issueTitle = issueTitle;
    this.issueForm.controls.issueTitle.setValue(issueTitle);

    const screenResolution = `${screen.width}x${screen.height} - ratio ${window.devicePixelRatio}x`;
    const viewportResolution = `${window.innerWidth}x${window.innerHeight}`;
    const ua = navigator.userAgent;
    this.metadataRows = [
      'URL: ' + window.location.href,
      'OJP version: ' + OJP_VERSION,
      'ojp-sdk version: ' + OJP.SDK_VERSION,
      'viewport-resolution: ' + viewportResolution,
      'screen-resolution: ' + screenResolution,
      'user-agent:' + ua,
    ];
    if (this.useNewIssueFlow) {
      this.metadataRows.unshift('RequestXML: ', 'ResponseXML: ');
    }
  }

  public async submitIssue(): Promise<void> {
    if (this.isLoading || this.issueURL !== null) {
      return;
    }

    this.errorMessage = null;
    if (this.issueForm.invalid) {
      this.issueForm.markAllAsTouched();
      return;
    }

    const requestXML = this.requestInfo?.requestXML;
    const responseXML = this.requestInfo?.responseXML;
    if (!requestXML || !responseXML) {
      this.errorMessage = 'Request and response XML are required to create an issue.';
      return;
    }

    const formValues = this.issueForm.getRawValue();
    const descriptionRows = [
      formValues.issueDescription.trim(),
      '',
      '----',
      'reporter: ' + formValues.issueReporter.trim(),
    ];
    const description = descriptionRows.concat(this.metadataRows).join('\n');
    const issueBody: CreateIssueBody = {
      title: formValues.issueTitle.trim(),
      description,
      requestXML,
      responseXML,
      projectKey: formValues.projectId,
    };

    this.isLoading = true;
    try {
      const issue = await this.httpService.createIssue(issueBody);
      this.issueURL = issue.issue_url;
    } catch (error) {
      this.errorMessage = 'Could not create the issue. Please try again.';
    } finally {
      this.isLoading = false;
    }
  }

  public async createGists(): Promise<void> {
    if (this.isLoading || this.gistLinks) {
      return;
    }

    this.errorMessage = null;
    if (!this.requestInfo?.requestXML || !this.requestInfo?.responseXML) {
      this.errorMessage = 'Request and response XML are required to create gists.';
      return;
    }

    this.isLoading = true;
    try {
      const gists = await this.httpService.createGists({
        requestXML: this.requestInfo.requestXML,
        responseXML: this.requestInfo.responseXML,
      });
      this.gistLinks = gists;
      const updateXMLRow = (row: string): string => {
        if (row.startsWith('RequestXML:')) return `RequestXML: ${gists.request}`;
        if (row.startsWith('ResponseXML:')) return `ResponseXML: ${gists.response}`;
        return row;
      };
      this.metadataRows = this.metadataRows.map(updateXMLRow);
    } catch (error) {
      this.errorMessage = 'Could not create gists. Please try again.';
    } finally {
      this.isLoading = false;
    }
  }

  public openGitHubIssue(): void {
    if (this.isLoading) {
      return;
    }

    const url = new URL('https://github.com/openTdataCH/ojp-meta/issues/new');
    url.search = new URLSearchParams({
      template: '1-issue.yml',
      title: this.issueTitle,
      diagnostics: this.metadataRows.join('\n'),
      stage: this.userTripService.currentAppStage.replace(/^V2-/, ''),
    }).toString();
    window.open(url.toString(), '_blank', 'noopener,noreferrer');
  }
}
