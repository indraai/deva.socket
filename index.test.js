"use strict";
// Socket Deva Test File
// Copyright ©2000-2026 Quinn A Michaels; All rights reserved. 
// Legal Signature Required For Lawful Use.
// Distributed under VLA:20467724524788182887 LICENSE.md
// Sunday, September 6, 2026 - 5:07:08 PM

const {expect} = require('chai')
const SocketDeva = require('./index.js');

describe(SocketDeva.me.name, () => {
  beforeEach(() => {
    return SocketDeva.init()
  });
  it('Check the SVARGA Object', () => {
    expect(SocketDeva).to.be.an('object');
    expect(SocketDeva).to.have.property('me');
    expect(SocketDeva).to.have.property('vars');
    expect(SocketDeva).to.have.property('listeners');
    expect(SocketDeva).to.have.property('methods');
    expect(SocketDeva).to.have.property('modules');
  });
})
